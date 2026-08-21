from flask import Blueprint, jsonify, current_app, request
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


@user_bp.route('/<user_id>/suspension', methods=['PATCH'])
@admin_required
def update_user_suspension(current_user, user_id):
    if str(current_user.get('_id')) == user_id:
        return jsonify({'message': 'You cannot suspend your own account'}), 400

    data = request.get_json() or {}
    if not isinstance(data.get('suspended'), bool):
        return jsonify({'message': 'Suspended must be true or false'}), 400

    try:
        user_object_id = ObjectId(user_id)
    except Exception:
        return jsonify({'message': 'Invalid user ID'}), 400

    target_user = current_app.db.users.find_one({'_id': user_object_id})
    if not target_user:
        return jsonify({'message': 'User not found'}), 404
    if target_user.get('role') in ('admin', 'superadmin'):
        return jsonify({'message': 'Administrator accounts cannot be suspended here'}), 400

    current_app.db.users.update_one(
        {'_id': user_object_id},
        {'$set': {'isSuspended': data['suspended']}},
    )
    return jsonify({'message': 'User suspended' if data['suspended'] else 'User reactivated'}), 200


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
