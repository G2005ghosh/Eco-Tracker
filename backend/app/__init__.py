import datetime
from flask import Flask
from flask_cors import CORS
from pymongo import MongoClient
from werkzeug.security import generate_password_hash
from app.config import Config

def init_admin(app):
    """Automatically seeds an initial system admin on app startup if none exists."""
    with app.app_context():
        db = app.db
        admin_email = app.config.get('SEED_ADMIN_EMAIL', 'admin@ecotracker.com')
        admin_password = app.config.get('SEED_ADMIN_PASSWORD', 'SuperAdminSecretPass123!')

        existing_admin = db.users.find_one({'role': 'admin'})
        if not existing_admin:
            db.users.insert_one({
                'name': 'System Superadmin',
                'email': admin_email,
                'password': generate_password_hash(admin_password),
                'role': 'admin',
                'createdAt': datetime.datetime.utcnow().isoformat()
            })
            print(f"👑 Default Superadmin seeded successfully! Email: {admin_email}")

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Enable CORS for React Frontend
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Connect to MongoDB Atlas (Explicitly targeting 'eco_tracker' database)
    client = MongoClient(app.config['MONGO_URI'])
    app.db = client['eco_tracker']

    # Initialize / Seed Superadmin account on boot
    init_admin(app)

    # Register Blueprints
    from app.routes.auth_routes import auth_bp
    from app.routes.issue_routes import issue_bp
    from app.routes.admin_routes import admin_bp
    from app.routes.user_routes import user_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(issue_bp, url_prefix='/api/issues')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(user_bp, url_prefix='/api/users')

    return app
