import jwt
from functools import wraps
from flask import request, jsonify, current_app
from bson import ObjectId

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        auth_header = request.headers.get('Authorization')

        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]

        if not token:
            return jsonify({'message': 'Authorization token is missing'}), 401

        try:
            secret = current_app.config['JWT_SECRET_KEY']
            
            data = jwt.decode(token, secret, algorithms=["HS256"])

            db = current_app.db
            
            # Match the payload from your auth_routes (checking both standard formats)
            user_id = data.get('user_id') or data.get('userId')
            
            if not user_id:
                return jsonify({'message': 'Invalid token structure'}), 401

            current_user = db.users.find_one({"_id": ObjectId(user_id)})
            
            if not current_user:
                return jsonify({'message': 'User not found'}), 401
            if current_user.get('isSuspended'):
                return jsonify({'message': 'This account has been suspended'}), 403

            # Convert ObjectId to string for JSON serialization later
            current_user['_id'] = str(current_user['_id'])
            
        except jwt.ExpiredSignatureError:
            return jsonify({'message': 'Token has expired'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'message': 'Invalid token'}), 401
        except Exception:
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
