import datetime
import base64
import re
from urllib.parse import urlparse
from flask import Blueprint, request, jsonify, current_app
from bson import ObjectId
from app.models import serialize_doc, serialize_list
from app.utils.decorators import token_required

issue_bp = Blueprint('issues', __name__)

MAX_IMAGE_BYTES = 5 * 1024 * 1024
DATA_IMAGE_PATTERN = re.compile(
    r'^data:image/(jpeg|jpg|png|gif|webp);base64,([A-Za-z0-9+/=]+)$',
    re.IGNORECASE
)


def validate_image_reference(image_url):
    if not image_url:
        return True
    if not isinstance(image_url, str) or len(image_url) > 8 * 1024 * 1024:
        return False

    data_match = DATA_IMAGE_PATTERN.match(image_url)
    if data_match:
        try:
            return len(base64.b64decode(data_match.group(2), validate=True)) <= MAX_IMAGE_BYTES
        except (ValueError, base64.binascii.Error):
            return False

    parsed = urlparse(image_url)
    return parsed.scheme in {'http', 'https'} and bool(parsed.netloc) and len(image_url) <= 2048

@issue_bp.route('', methods=['GET'])
def get_all_issues():
    try:
        db = current_app.db
        issues = list(db.issues.find().sort('createdAt', -1))
        return jsonify(serialize_list(issues)), 200
    except Exception as e:
        print(f"❌ Error fetching issues: {e}")
        return jsonify({'message': 'Database error'}), 500

@issue_bp.route('/my-reports', methods=['GET'])
@token_required
def get_my_reports(current_user):
    try:
        db = current_app.db
        issues = list(db.issues.find({'userId': current_user['_id']}).sort('createdAt', -1))
        return jsonify(serialize_list(issues)), 200
    except Exception as e:
        print(f"❌ Error fetching user reports: {e}")
        return jsonify({'message': 'Database error'}), 500

@issue_bp.route('', methods=['POST'])
@token_required
def create_issue(current_user):
    data = request.get_json()
    db = current_app.db

    title = data.get('title')
    category = data.get('category', 'Waste')
    severity = data.get('severity', 'Medium')
    lat = data.get('lat')
    lng = data.get('lng')

    if not title or lat is None or lng is None:
        return jsonify({'message': 'Title, latitude, and longitude are required'}), 400

    image_url = data.get('imageUrl', '')
    if not validate_image_reference(image_url):
        return jsonify({'message': 'Image must be a valid HTTP(S) URL or an image under 5MB.'}), 400

    try:
        issue_doc = {
            'title': title,
            'category': category,
            'severity': severity,
            'lat': float(lat),
            'lng': float(lng),
            'imageUrl': image_url,
            'status': 'Pending',
            'userId': current_user['_id'],
            'reportedBy': current_user.get('name', 'Citizen'),
            'createdAt': datetime.datetime.utcnow().isoformat()
        }

        result = db.issues.insert_one(issue_doc)
        issue_doc['_id'] = str(result.inserted_id)
        
        # Ensure userId is stringified for JSON compatibility before returning
        if isinstance(issue_doc.get('userId'), ObjectId):
            issue_doc['userId'] = str(issue_doc['userId'])

        return jsonify(issue_doc), 201
        
    except Exception as e:
        print(f"❌ Error creating issue: {e}")
        return jsonify({'message': 'Internal server error while saving issue'}), 500

@issue_bp.route('/<issue_id>', methods=['PUT', 'PATCH'])
@token_required
def update_issue(current_user, issue_id):
    db = current_app.db
    data = request.get_json()

    update_fields = {}
    if 'status' in data:
        update_fields['status'] = data['status']
    if 'adminNote' in data:
        update_fields['adminNote'] = data['adminNote']
    if 'severity' in data:
        update_fields['severity'] = data['severity']

    if not update_fields:
        return jsonify({'message': 'No valid fields provided for update'}), 400

    try:
        obj_id = ObjectId(issue_id)
        
        result = db.issues.update_one(
            {'_id': obj_id},
            {'$set': update_fields}
        )

        if result.matched_count == 0:
            return jsonify({'message': 'Issue not found'}), 404

        updated_issue = db.issues.find_one({'_id': obj_id})
        return jsonify(serialize_doc(updated_issue)), 200
        
    except Exception as e:
        print(f"❌ Error updating issue: {e}")
        return jsonify({'message': 'Invalid format or database error'}), 400
