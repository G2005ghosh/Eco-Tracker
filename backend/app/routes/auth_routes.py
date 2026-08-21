import datetime
import re
from flask import Blueprint, request, jsonify, current_app
from werkzeug.security import generate_password_hash, check_password_hash
import jwt
from pymongo.errors import PyMongoError
from app.extensions import limiter

auth_bp = Blueprint('auth', __name__)
PASSWORD_PATTERN = re.compile(r'^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$')

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    db = current_app.db

    name = data.get('name')
    email = data.get('email')
    password = data.get('password')

    if not name or not email or not password:
        return jsonify({'error': 'Please fill in all required fields'}), 400

    if not PASSWORD_PATTERN.match(password):
        return jsonify({
            'error': 'Password must be at least 8 characters and include uppercase, lowercase, and a number.'
        }), 400

    try:
        # Check if user already exists in MongoDB
        if db.users.find_one({'email': email}):
            return jsonify({'error': 'Email is already registered'}), 400

        hashed_password = generate_password_hash(password)

        user_doc = {
            'name': name,
            'email': email,
            'password': hashed_password,
            # Public registration must never be able to assign privileged roles.
            # Administrator accounts are provisioned separately by trusted staff.
            'role': 'user',
            'createdAt': datetime.datetime.utcnow().isoformat()
        }

        result = db.users.insert_one(user_doc)
        
        return jsonify({
            'message': 'User registered successfully',
            'userId': str(result.inserted_id)
        }), 201

    except PyMongoError as e:
        # This catches Atlas permission errors and stops the app from crashing!
        print(f"❌ MongoDB Error during registration: {e}")
        return jsonify({'error': 'Database error: Please check server logs.'}), 500


@auth_bp.route('/login', methods=['POST'])
@limiter.limit('5 per minute')
def login():
    data = request.get_json()
    db = current_app.db

    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'error': 'Email and password are required'}), 400

    try:
        user = db.users.find_one({'email': email})

        if not user or not check_password_hash(user['password'], password):
            return jsonify({'error': 'Invalid email or password'}), 401
        if user.get('isSuspended'):
            return jsonify({'error': 'This account has been suspended. Please contact support.'}), 403

        token_hours = max(1, int(current_app.config.get('JWT_ACCESS_HOURS', 1)))
        secret_key = current_app.config['JWT_SECRET_KEY']
        token = jwt.encode({
            'user_id': str(user['_id']),
            'role': user.get('role', 'user'),
            'iat': datetime.datetime.utcnow(),
            'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=token_hours)
        }, secret_key, algorithm='HS256')

        return jsonify({
            'token': token,
            'user': {
                'id': str(user['_id']),
                'name': user.get('name'),
                'email': user.get('email'),
                'role': user.get('role', 'user')
            }
        }), 200

    except PyMongoError as e:
        print(f"❌ MongoDB Error during login: {e}")
        return jsonify({'error': 'Database error: Please check server logs.'}), 500
