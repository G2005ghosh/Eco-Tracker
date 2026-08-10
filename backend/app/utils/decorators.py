import jwt
from functools import wraps
from flask import request, jsonify, current_app
from bson import ObjectId

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        auth_header = request.headers.get('Authorization')

        print(f"🔍 DEBUG: Incoming Authorization Header: {auth_header}")

        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]

        if not token:
            print("❌ DEBUG: Token is missing or formatted incorrectly in the header!")
            return jsonify({'message': 'Authorization token is missing'}), 401

        try:
            # Safely grab the secret key (checks for JWT_SECRET_KEY first, falls back to SECRET_KEY)
            secret = current_app.config.get('JWT_SECRET_KEY', current_app.config.get('SECRET_KEY'))
            
            data = jwt.decode(token, secret, algorithms=["HS256"])
            print(f"🔍 DEBUG: Decoded Token Data: {data}")

            db = current_app.db
            
            # Match the payload from your auth_routes (checking both standard formats)
            user_id = data.get('user_id') or data.get('userId')
            
            if not user_id:
                print("❌ DEBUG: No user ID found inside the decoded token!")
                return jsonify({'message': 'Invalid token structure'}), 401

            current_user = db.users.find_one({"_id": ObjectId(user_id)})
            
            if not current_user:
                print(f"❌ DEBUG: User with ID {user_id} does not exist in the database!")
                return jsonify({'message': 'User not found'}), 401

            # Convert ObjectId to string for JSON serialization later
            current_user['_id'] = str(current_user['_id'])
            print("✅ DEBUG: Token is valid and user is authenticated!")
            
        except jwt.ExpiredSignatureError:
            print("❌ DEBUG: The token has expired!")
            return jsonify({'message': 'Token has expired'}), 401
        except jwt.InvalidTokenError as e:
            print(f"❌ DEBUG: The token is invalid: {e}")
            return jsonify({'message': 'Invalid token'}), 401
        except Exception as e:
            print(f"❌ DEBUG: Unexpected token processing error: {e}")
            return jsonify({'message': 'Failed to process token'}), 401

        return f(current_user, *args, **kwargs)

    return decorated

def admin_required(f):
    @wraps(f)
    @token_required
    def decorated(current_user, *args, **kwargs):
        if current_user.get('role') not in ('admin', 'superadmin'):
            return jsonify({'message': 'Admin privilege required'}), 403
        return f(current_user, *args, **kwargs)

    return decorated
