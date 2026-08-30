import logging
import os

import certifi
import cloudinary
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import RequestEntityTooLarge
from werkzeug.middleware.proxy_fix import ProxyFix
from pymongo import MongoClient
from pymongo.errors import PyMongoError

from app.extensions import limiter


load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))
logging.getLogger('werkzeug').setLevel(logging.ERROR)


def create_app():
    """Create the EcoTracker API with its production configuration."""
    app = Flask(__name__)
    app.db = None

    jwt_secret_key = (os.getenv('JWT_SECRET_KEY') or os.getenv('SECRET_KEY') or '').strip()
    if not jwt_secret_key:
        raise RuntimeError('JWT_SECRET_KEY must be configured before starting the application')

    app.config['SECRET_KEY'] = jwt_secret_key
    app.config['JWT_SECRET_KEY'] = jwt_secret_key
    app.config['JWT_ACCESS_HOURS'] = os.getenv('JWT_ACCESS_HOURS', '1')
    redis_url = os.getenv('REDIS_URL', '').strip()
    app.config['RATELIMIT_STORAGE_URI'] = (
        redis_url if redis_url.startswith(('redis://', 'rediss://')) else 'memory://'
    )
    app.config['MAX_CONTENT_LENGTH'] = 6 * 1024 * 1024
    app.config['UPLOAD_FOLDER'] = os.getenv(
        'UPLOAD_FOLDER', os.path.join(os.path.dirname(__file__), '..', 'uploads')
    )
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    cloudinary_credentials = {
        'cloud_name': os.getenv('CLOUDINARY_CLOUD_NAME', '').strip(),
        'api_key': os.getenv('CLOUDINARY_API_KEY', '').strip(),
        'api_secret': os.getenv('CLOUDINARY_API_SECRET', '').strip(),
    }
    app.config['CLOUDINARY_ENABLED'] = all(cloudinary_credentials.values())
    if app.config['CLOUDINARY_ENABLED']:
        cloudinary.config(secure=True, **cloudinary_credentials)
    trusted_proxy_count = int(os.getenv('TRUSTED_PROXY_COUNT', '0'))
    if trusted_proxy_count:
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=trusted_proxy_count, x_proto=trusted_proxy_count)

    allowed_origins = [
        origin.strip()
        for origin in os.getenv('CLIENT_ORIGIN', 'http://localhost:5173').split(',')
        if origin.strip()
    ]
    CORS(app, resources={r'/api/*': {'origins': allowed_origins}}, supports_credentials=True)
    limiter.init_app(app)

    @app.before_request
    def require_database():
        # Auto-reconnect if database connection was lost or failed at boot
        if app.db is None:
            try:
                mongodb_uri = os.getenv('MONGODB_URI') or os.getenv('MONGO_URI') or ''
                if mongodb_uri:
                    client_kwargs = {'serverSelectionTimeoutMS': 5000}
                    if mongodb_uri.startswith('mongodb+srv://') or 'tls=true' in mongodb_uri.lower() or 'ssl=true' in mongodb_uri.lower():
                        client_kwargs['tlsCAFile'] = certifi.where()
                    
                    client = MongoClient(mongodb_uri, **client_kwargs)
                    client.admin.command('ping')
                    database_name = mongodb_uri.split('/')[-1].split('?')[0] or 'eco_tracker'
                    app.db = client[database_name]
                    app.logger.info('Successfully reconnected to MongoDB database %s.', database_name)
            except Exception as e:
                app.logger.error('Database auto-reconnect failed: %s', e)

        # Browser CORS preflight requests must not depend on the database.
        if request.method != 'OPTIONS' and request.path.startswith('/api/') and app.db is None:
            return jsonify({
                'error': 'Database unavailable',
                'message': 'Database connection is not ready. Please try again shortly.',
            }), 503

    @app.after_request
    def add_security_headers(response):
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-Frame-Options'] = 'DENY'
        response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        response.headers['Permissions-Policy'] = 'geolocation=(self), camera=(self)'
        if request.is_secure:
            response.headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains'
        return response

    @app.errorhandler(RequestEntityTooLarge)
    def file_too_large(_error):
        return jsonify({'message': 'Request is too large. Images must be 5MB or smaller.'}), 413

    mongodb_uri = os.getenv('MONGODB_URI') or os.getenv('MONGO_URI') or ''
    try:
        if not mongodb_uri:
            raise RuntimeError('MONGODB_URI is not configured')

        client_kwargs = {'serverSelectionTimeoutMS': 5000}
        if mongodb_uri.startswith('mongodb+srv://') or 'tls=true' in mongodb_uri.lower() or 'ssl=true' in mongodb_uri.lower():
            client_kwargs['tlsCAFile'] = certifi.where()

        client = MongoClient(mongodb_uri, **client_kwargs)
        client.admin.command('ping')
        database_name = mongodb_uri.split('/')[-1].split('?')[0] or 'eco_tracker'
        app.db = client[database_name]
        app.logger.info('Connected to MongoDB database %s.', database_name)
    except (PyMongoError, RuntimeError) as error:
        app.config['DB_ERROR'] = str(error)
        app.logger.error('Database connection error: %s', error)

    from app.routes.admin_routes import admin_bp
    from app.routes.auth_routes import auth_bp
    from app.routes.issue_routes import issue_bp
    from app.routes.user_routes import user_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(issue_bp, url_prefix='/api/issues')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(user_bp, url_prefix='/api/users')

    @app.route('/')
    def index():
        return {'message': 'EcoTracker API is running successfully!'}, 200

    @app.route('/uploads/<path:filename>')
    def uploaded_file(filename):
        return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

    return app
