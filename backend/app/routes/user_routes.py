from flask import Blueprint, jsonify, current_app
from bson import ObjectId
from app.models import serialize_list
from app.utils.decorators import admin_required

user_bp = Blueprint('users', __name__)


@user_bp.route('', methods=['GET'])
@admin_required
def get_users(current_user):
    users = list(
        current_app.db.users.find(
            {},
            {'password': 0}
        ).sort('createdAt', -1)
    )
    return jsonify(serialize_list(users)), 200


@user_bp.route('/<user_id>', methods=['DELETE'])
@admin_required
def delete_user(current_user, user_id):
    if str(current_user.get('_id')) == user_id:
        return jsonify({'message': 'You cannot delete your own account'}), 400

    try:
        result = current_app.db.users.delete_one({'_id': ObjectId(user_id)})
    except Exception:
        return jsonify({'message': 'Invalid user ID'}), 400

    if result.deleted_count == 0:
        return jsonify({'message': 'User not found'}), 404

    return jsonify({'message': 'User deleted successfully'}), 200
