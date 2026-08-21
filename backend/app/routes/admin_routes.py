import datetime

from flask import Blueprint, request, jsonify, current_app
from bson import ObjectId
from app.models import serialize_doc
from app.utils.decorators import admin_required
from app.routes.issue_routes import validate_image_reference

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/issues/<id>/status', methods=['PATCH'])
@admin_required
def update_issue_status(current_user, id):
    data = request.get_json()
    status = data.get('status')
    db = current_app.db

    if status not in ['Pending', 'In Progress', 'Resolved']:
        return jsonify({'message': 'Invalid status'}), 400
    if status == 'Resolved':
        resolution_note = data.get('message', '').strip()
        resolution_photo_url = data.get('resolutionPhotoUrl', '').strip()
        if not resolution_note:
            return jsonify({'message': 'A resolution note is required before resolving a report'}), 400
        if resolution_photo_url and not validate_image_reference(resolution_photo_url):
            return jsonify({'message': 'Resolution photo must be a valid HTTP(S) URL'}), 400

    result = db.issues.find_one_and_update(
        {'_id': ObjectId(id)},
        {
            '$set': {'status': status, 'updatedAt': datetime.datetime.utcnow().isoformat(),
                     **({'resolutionNote': resolution_note, 'resolutionPhotoUrl': resolution_photo_url} if status == 'Resolved' else {})},
            '$push': {'statusHistory': {
                'status': status,
                'updatedAt': datetime.datetime.utcnow().isoformat(),
                'message': data.get('message', 'Status updated by the response team'),
            }},
        },
        return_document=True
    )

    if not result:
        return jsonify({'message': 'Issue not found'}), 404

    return jsonify(serialize_doc(result)), 200

@admin_bp.route('/issues/<id>', methods=['DELETE'])
@admin_required
def delete_issue(current_user, id):
    db = current_app.db
    result = db.issues.delete_one({'_id': ObjectId(id)})

    if result.deleted_count == 0:
        return jsonify({'message': 'Issue not found'}), 404

    return jsonify({'message': 'Issue deleted successfully'}), 200
