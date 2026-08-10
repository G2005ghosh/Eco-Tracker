import os
import logging
import certifi
from flask import Flask, jsonify, request
from flask_cors import CORS
from pymongo import MongoClient
from pymongo.errors import PyMongoError
from dotenv import load_dotenv
from app.extensions import limiter

# Silence standard Werkzeug HTTP request access logs from the terminal
logging.getLogger('werkzeug').setLevel(logging.ERROR)

load_dotenv(os.path.join(os.path.dirname(__file__), '.env'))

def create_app():
    app = Flask(__name__)
    app.db = None

    @app.before_request
    def require_database():
        if request.path.startswith('/api/') and app.db is None:
            return jsonify({
                'error': 'Database unavailable',
                'message': app.config.get('DB_ERROR', 'Database connection is not ready')
            }), 503
    
    # Enable CORS explicitly for all /api/ routes
    allowed_origins = [
        origin.strip()
        for origin in os.getenv('CLIENT_ORIGIN', 'http://localhost:5173').split(',')
        if origin.strip()
    ]

    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": allowed_origins
            }
        },
        supports_credentials=True,
    )
    limiter.init_app(app)

    # Configuration
    MONGODB_URI = os.getenv('MONGODB_URI') or os.getenv('MONGO_URI') or ''
    app.config['SECRET_KEY'] = (
        os.getenv('SECRET_KEY') or os.getenv('JWT_SECRET_KEY') or 'change-this-secret'
    ).strip()
    app.config['JWT_SECRET_KEY'] = app.config['SECRET_KEY']
    app.config['JWT_ACCESS_HOURS'] = os.getenv('JWT_ACCESS_HOURS', '1')

    try:
        if not MONGODB_URI:
            raise RuntimeError('MONGODB_URI is not configured')

        client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=5000, tlsCAFile=certifi.where())
        client.admin.command('ping')
        
        db_name = MONGODB_URI.split('/')[-1].split('?')[0] or 'eco_tracker'
        app.db = client[db_name]
        print("✅ Connected to MongoDB successfully.")
        print(f"📂 Active Database: '{db_name}'")

    except (PyMongoError, RuntimeError) as e:
        app.config['DB_ERROR'] = str(e)
        print(f"❌ Database Connection Error: {e}")

    # Register Blueprints
    from app.routes.auth_routes import auth_bp
    from app.routes.issue_routes import issue_bp
    from app.routes.admin_routes import admin_bp
    from app.routes.user_routes import user_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(issue_bp, url_prefix='/api/issues')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(user_bp, url_prefix='/api/users')

    @app.route('/')
    def index():
        return {"message": "EcoTracker API is running successfully!"}, 200

    return app

app = create_app()

if __name__ == '__main__':
    app.run(debug=False, host='0.0.0.0', port=int(os.getenv('PORT', '5000')))