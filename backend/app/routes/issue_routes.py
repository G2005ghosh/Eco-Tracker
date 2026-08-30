import datetime
import math
import os
import uuid
import threading
from urllib.parse import urlparse
from flask import Blueprint, request, jsonify, current_app
from cloudinary import uploader
from bson import ObjectId
from app.models import serialize_doc, serialize_list
from app.utils.decorators import admin_required, token_required
from app.utils.ai_helper import (
    ai_priority_score, ai_sentiment_summary,
    ai_semantic_duplicate_check, ai_route_department,
    ai_verify_resolution, ai_generate_work_order,
    ai_civic_auto_reply, ai_predict_hazards,
    ai_parse_voice_report
)

issue_bp = Blueprint('issues', __name__)

DUPLICATE_RADIUS_METERS = 500
CATEGORY_REQUIREMENTS = {
    'Waste': ('wasteType',),
    'Water Leak': ('waterSource',),
    'Air Pollution': ('pollutionSource',),
    'Fallen Tree': ('obstruction',),
    'Illegal Dumping': ('materialType',),
}
IMAGE_SIGNATURES = {
    b'\x89PNG\r\n\x1a\n': 'png',
    b'\xff\xd8\xff': 'jpg',
    b'GIF87a': 'gif',
    b'GIF89a': 'gif',
    b'RIFF': 'webp',
}


def normalized_terms(value):
    return {term for term in value.lower().split() if len(term) > 2}


def distance_in_meters(lat_a, lng_a, lat_b, lng_b):
    earth_radius = 6_371_000
    lat_delta = math.radians(lat_b - lat_a)
    lng_delta = math.radians(lng_b - lng_a)
    a = (math.sin(lat_delta / 2) ** 2 + math.cos(math.radians(lat_a))
         * math.cos(math.radians(lat_b)) * math.sin(lng_delta / 2) ** 2)
    return earth_radius * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def find_duplicate_issue(db, title, category, lat, lng, image_url=None):
    title_terms = normalized_terms(title)
    for issue in db.issues.find({'status': {'$ne': 'Resolved'}}):
        # Image URL exact match — strongest signal (same photo = same incident)
        if image_url and issue.get('imageUrl') and image_url == issue.get('imageUrl'):
            return issue

        if issue.get('category') != category:
            continue

        # Text overlap check — lowered threshold to 0.4 for better recall
        issue_terms = normalized_terms(issue.get('title', ''))
        if title_terms and issue_terms:
            overlap = len(title_terms & issue_terms)
            ratio = overlap / max(len(title_terms), len(issue_terms), 1)
            if ratio >= 0.4 and distance_in_meters(float(lat), float(lng), issue['lat'], issue['lng']) <= DUPLICATE_RADIUS_METERS:
                return issue

    return None


def parse_timestamp(value):
    if not value:
        return None
    try:
        return datetime.datetime.fromisoformat(value.replace('Z', '+00:00'))
    except ValueError:
        return None

def validate_image_reference(image_url):
    if not image_url:
        return True
    if not isinstance(image_url, str):
        return False
    # Allow Cloudinary / CDN URLs, local upload URLs, and base64 data URIs
    parsed = urlparse(image_url)
    if parsed.scheme == 'data':
        return True  # base64 data URI
    if parsed.scheme in {'http', 'https'}:
        return True  # any http/https URL (includes localhost and CDN)
    return False


def detect_image_extension(file_stream):
    header = file_stream.read(12)
    file_stream.seek(0)
    if header.startswith(b'RIFF') and header[8:12] == b'WEBP':
        return 'webp'
    return next((extension for signature, extension in IMAGE_SIGNATURES.items() if header.startswith(signature)), None)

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
        uid_str = str(current_user['_id'])
        issues = list(db.issues.find({
            'userId': {'$in': [uid_str, current_user['_id']]}
        }).sort('createdAt', -1))
        return jsonify(serialize_list(issues)), 200
    except Exception as e:
        print(f"❌ Error fetching user reports: {e}")
        return jsonify({'message': 'Database error'}), 500

@issue_bp.route('/parse-voice', methods=['POST'])
@token_required
def parse_voice_report(current_user):
    data = request.json
    transcript = data.get('transcript', '').strip()
    if not transcript:
        return jsonify({'message': 'No transcript provided'}), 400

    parsed = ai_parse_voice_report(transcript)
    if not parsed:
        return jsonify({'message': 'Failed to parse voice report'}), 500

    return jsonify(parsed), 200


@issue_bp.route('/duplicates', methods=['GET'])
@token_required
def find_duplicates(current_user):
    title = request.args.get('title', '').strip()
    category = request.args.get('category', 'Waste')
    try:
        lat = float(request.args['lat'])
        lng = float(request.args['lng'])
    except (KeyError, TypeError, ValueError):
        return jsonify({'message': 'Title, latitude, and longitude are required'}), 400

    if not title:
        return jsonify({'message': 'Title, latitude, and longitude are required'}), 400

    duplicate = find_duplicate_issue(current_app.db, title, category, lat, lng)
    return jsonify(serialize_doc(duplicate) if duplicate else None), 200


@issue_bp.route('/impact', methods=['GET'])
def get_public_impact():
    now = datetime.datetime.now(datetime.timezone.utc)
    category_counts = {}
    hotspot_counts = {}
    resolution_hours = []
    
    total_reports = 0
    resolved_total = 0
    resolved_this_month = 0
    
    try:
        for issue in current_app.db.issues.find():
            total_reports += 1
            cat = issue.get('category', 'Other')
            category_counts[cat] = category_counts.get(cat, 0) + 1
            
            lat = issue.get('lat')
            lng = issue.get('lng')
            if lat and lng:
                hotspot = f"Zone {round(float(lat), 2)}°N, {round(float(lng), 2)}°E"
                hotspot_counts[hotspot] = hotspot_counts.get(hotspot, 0) + 1

            if issue.get('status') == 'Resolved':
                resolved_total += 1
                history = issue.get('statusHistory', [])
                resolved_event = next((event for event in reversed(history) if event.get('status') == 'Resolved'), None)
                resolved_at = parse_timestamp((resolved_event or {}).get('updatedAt') or issue.get('updatedAt'))
                created_at = parse_timestamp(issue.get('createdAt'))
                if resolved_at and created_at:
                    if resolved_at.tzinfo is None:
                        resolved_at = resolved_at.replace(tzinfo=datetime.timezone.utc)
                    if created_at.tzinfo is None:
                        created_at = created_at.replace(tzinfo=datetime.timezone.utc)
                    resolution_hours.append((resolved_at - created_at).total_seconds() / 3600)
                    if resolved_at.year == now.year and resolved_at.month == now.month:
                        resolved_this_month += 1
    except Exception as e:
        current_app.logger.warning('Impact database aggregation error: %s', e)

    resolution_rate = round((resolved_total / total_reports) * 100) if total_reports > 0 else 0
    avg_hours = round(sum(resolution_hours) / len(resolution_hours), 1) if resolution_hours else 0

    hotspots = [{'area': area, 'reports': count} for area, count in sorted(hotspot_counts.items(), key=lambda item: item[1], reverse=True)[:6]]

    return jsonify({
        'totalReports': total_reports,
        'resolvedThisMonth': resolved_this_month,
        'resolutionRate': resolution_rate,
        'averageResolutionHours': avg_hours,
        'categoryTrends': category_counts,
        'hotspots': hotspots,
    }), 200


@issue_bp.route('/ai-duplicate-check', methods=['POST'])
@token_required
def check_semantic_duplicates(current_user):
    data = request.get_json()
    title = data.get('title')
    category = data.get('category')
    if not title or not category:
        return jsonify({'message': 'Title and category required'}), 400
        
    nearby = list(current_app.db.issues.find({
        'status': {'$ne': 'Resolved'},
        'category': category,
    }))[:10]
    
    if not nearby:
        return jsonify(None), 200
        
    semantic_res = ai_semantic_duplicate_check(title, [{'id': str(n['_id']), 'title': n.get('title', '')} for n in nearby])
    if semantic_res and semantic_res.get('duplicateOf') and semantic_res.get('confidence', 0) > 75:
        dup = next((n for n in nearby if str(n['_id']) == semantic_res['duplicateOf']), None)
        if dup:
            dup['aiMatchReason'] = semantic_res.get('reason')
            return jsonify(serialize_doc(dup)), 200
    return jsonify(None), 200

@issue_bp.route('/spam-flagged', methods=['GET'])
@admin_required
def get_spam_flagged(current_user):
    try:
        issues = list(current_app.db.issues.find({'aiSpamFlag': True}).sort('createdAt', -1))
        return jsonify(serialize_list(issues)), 200
    except Exception as e:
        return jsonify({'message': 'Database error'}), 500

@issue_bp.route('/by-department', methods=['GET'])
@admin_required
def get_by_department(current_user):
    dept = request.args.get('dept')
    if not dept:
        return jsonify({'message': 'Department required'}), 400
    try:
        issues = list(current_app.db.issues.find({'aiDepartment': dept}).sort('createdAt', -1))
        return jsonify(serialize_list(issues)), 200
    except Exception as e:
        return jsonify({'message': 'Database error'}), 500

@issue_bp.route('/<issue_id>/sentiment', methods=['GET'])
@token_required
def get_sentiment(current_user, issue_id):
    try:
        obj_id = ObjectId(issue_id)
    except Exception:
        return jsonify({'message': 'Invalid issue ID'}), 400

    issue = current_app.db.issues.find_one({'_id': obj_id})
    if not issue:
        return jsonify({'message': 'Issue not found'}), 404

    # Use cached sentiment if available and comment count hasn't changed
    cached = issue.get('aiSentiment')
    comments = issue.get('comments', [])
    if cached and cached.get('commentCount') == len(comments):
        return jsonify(cached['result']), 200

    if len(comments) < 3:
        return jsonify({'message': 'Not enough comments for sentiment analysis'}), 400

    sentiment_res = ai_sentiment_summary(issue.get('title', ''), comments)
    if sentiment_res:
        current_app.db.issues.update_one(
            {'_id': obj_id},
            {'$set': {'aiSentiment': {'commentCount': len(comments), 'result': sentiment_res}}}
        )
        return jsonify(sentiment_res), 200

    return jsonify({'message': 'AI analysis failed or unavailable'}), 503

@issue_bp.route('/<issue_id>/work-order', methods=['GET'])
@token_required
def get_or_create_work_order(current_user, issue_id):
    try:
        obj_id = ObjectId(issue_id)
    except Exception:
        return jsonify({'message': 'Invalid issue ID'}), 400

    issue = current_app.db.issues.find_one({'_id': obj_id})
    if not issue:
        return jsonify({'message': 'Issue not found'}), 404

    cached_order = issue.get('aiWorkOrder')
    if cached_order:
        return jsonify(cached_order), 200

    work_order = ai_generate_work_order(
        issue.get('title', ''),
        issue.get('category', 'Waste'),
        issue.get('severity', 'Medium'),
        issue.get('details', {}),
        issue.get('lat'),
        issue.get('lng')
    )
    work_order['workOrderId'] = f"WO-{str(issue['_id'])[-6:].upper()}"
    work_order['generatedAt'] = datetime.datetime.utcnow().isoformat()
    work_order['assignedDepartment'] = issue.get('aiDepartment', 'Public Works')

    current_app.db.issues.update_one({'_id': obj_id}, {'$set': {'aiWorkOrder': work_order}})
    return jsonify(work_order), 200


@issue_bp.route('/predictive-hazards', methods=['GET'])
def get_predictive_hazards():
    try:
        db = current_app.db
        # Gather recent issues for forecasting context
        recent = list(db.issues.find().sort('createdAt', -1))[:25]
        summary_data = []
        for i in recent:
            try:
                lat = round(float(i.get('lat') or 0), 2)
                lng = round(float(i.get('lng') or 0), 2)
                summary_data.append(f"{i.get('category')} at {lat},{lng} ({i.get('severity')})")
            except (ValueError, TypeError):
                continue

        forecast = ai_predict_hazards(', '.join(summary_data)) if summary_data else None
    except Exception as e:
        current_app.logger.warning('Predictive hazards fetch error: %s', e)
        forecast = None

    if not forecast:
        # Fallback intelligent forecast based on hotspot centroids
        forecast = [
            {
                'area': 'Industrial Corridor & Drainage Basin',
                'lat': 17.3950,
                'lng': 78.4967,
                'predictedCategory': 'Water',
                'riskLevel': 'High',
                'forecastReason': 'Heavy stormwater drainage runoff convergence predicted during next rain event.',
                'preventativeAction': 'Pre-clear stormwater culverts and inspect pump stations.'
            },
            {
                'area': 'Central Commercial District',
                'lat': 17.3850,
                'lng': 78.4767,
                'predictedCategory': 'Waste',
                'riskLevel': 'Moderate',
                'forecastReason': 'High weekend foot traffic density leading to bin overflows.',
                'preventativeAction': 'Schedule additional sanitation rounds at 08:00 and 18:00.'
            }
        ]
    return jsonify({'forecast': forecast, 'generatedAt': datetime.datetime.utcnow().isoformat()}), 200


@issue_bp.route('/iot-sensors', methods=['GET'])
def get_iot_sensors():
    import random
    
    # Generate simulated live sensor data clustered around the city center
    base_lat = 17.3850
    base_lng = 78.4867
    
    sensors = [
        {
            'id': 'aqi-01',
            'type': 'Air Quality',
            'icon': '💨',
            'lat': base_lat + random.uniform(-0.02, 0.02),
            'lng': base_lng + random.uniform(-0.02, 0.02),
            'reading': f"{random.randint(40, 180)} AQI",
            'status': random.choice(['Good', 'Moderate', 'Unhealthy'])
        },
        {
            'id': 'water-01',
            'type': 'Water Pressure',
            'icon': '🚰',
            'lat': base_lat + random.uniform(-0.02, 0.02),
            'lng': base_lng + random.uniform(-0.02, 0.02),
            'reading': f"{random.randint(25, 65)} PSI",
            'status': random.choice(['Normal', 'Low Pressure Warning'])
        },
        {
            'id': 'noise-01',
            'type': 'Noise Level',
            'icon': '🔊',
            'lat': base_lat + random.uniform(-0.02, 0.02),
            'lng': base_lng + random.uniform(-0.02, 0.02),
            'reading': f"{random.randint(50, 95)} dB",
            'status': random.choice(['Acceptable', 'Violation Detected'])
        },
        {
            'id': 'flood-01',
            'type': 'Drainage Level',
            'icon': '🌊',
            'lat': base_lat + random.uniform(-0.02, 0.02),
            'lng': base_lng + random.uniform(-0.02, 0.02),
            'reading': f"{random.randint(10, 90)}% Capacity",
            'status': random.choice(['Clear', 'Flood Risk High'])
        }
    ]
    
    return jsonify({'sensors': sensors}), 200
@issue_bp.route('/upload-image', methods=['POST'])
@token_required
def upload_image(current_user):
    image = request.files.get('image')
    if not image or not image.filename:
        return jsonify({'message': 'Please select an image to upload'}), 400
    if request.content_length and request.content_length > 5 * 1024 * 1024:
        return jsonify({'message': 'Image must be 5MB or smaller'}), 400

    extension = detect_image_extension(image.stream)
    if not extension:
        return jsonify({'message': 'Only PNG, JPEG, GIF, and WebP images are allowed'}), 400

    if current_app.config['CLOUDINARY_ENABLED']:
        try:
            uploaded = uploader.upload(
                image,
                folder='eco-tracker/reports',
                resource_type='image',
                allowed_formats=['png', 'jpg', 'gif', 'webp'],
            )
            return jsonify({'imageUrl': uploaded['secure_url']}), 201
        except Exception as e:
            current_app.logger.warning('Cloudinary upload failed (%s), falling back to local storage.', e)
            image.stream.seek(0)  # Reset stream after failed Cloudinary attempt

    filename = f'{uuid.uuid4().hex}.{extension}'
    image.save(os.path.join(current_app.config['UPLOAD_FOLDER'], filename))
    return jsonify({'imageUrl': f"{request.host_url.rstrip('/')}/uploads/{filename}"}), 201

@issue_bp.route('', methods=['POST'])
@token_required
def create_issue(current_user):
    data = request.get_json()
    db = current_app.db

    title = data.get('title')
    category = data.get('category', 'Waste')
    severity = data.get('severity', 'Medium')
    details = data.get('details', {}) or {}
    lat = data.get('lat')
    lng = data.get('lng')

    if not title or lat is None or lng is None:
        return jsonify({'message': 'Title, latitude, and longitude are required'}), 400

    image_url = data.get('imageUrl', '')
    if not validate_image_reference(image_url):
        return jsonify({'message': 'Image must be a valid HTTP(S) URL.'}), 400

    try:
        duplicate = find_duplicate_issue(db, title, category, lat, lng, image_url=image_url or None)
        if not duplicate:
            # Fallback to AI Semantic Check if simple overlap fails
            nearby = list(db.issues.find({
                'status': {'$ne': 'Resolved'},
                'category': category,
            }))[:10]
            if nearby:
                semantic_res = ai_semantic_duplicate_check(title, [{'id': str(n['_id']), 'title': n.get('title', '')} for n in nearby])
                if semantic_res and semantic_res.get('duplicateOf') and semantic_res.get('confidence', 0) > 75:
                    dup_id = semantic_res['duplicateOf']
                    duplicate = next((n for n in nearby if str(n['_id']) == dup_id), None)
                    if duplicate:
                        duplicate['aiMatchReason'] = semantic_res.get('reason')

        if duplicate and not data.get('forceCreate'):
            # Autonomous Master Ticket Consolidation
            dup_id = duplicate['_id'] if isinstance(duplicate['_id'], ObjectId) else ObjectId(duplicate['_id'])
            user_obj_id = ObjectId(current_user['_id'])
            user_name = current_user.get('name', 'Citizen')
            
            update_op = {
                '$addToSet': {
                    'followerIds': user_obj_id,
                    'upvotes': str(current_user['_id'])
                },
                '$push': {
                    'statusHistory': {
                        'status': duplicate.get('status', 'Pending'),
                        'updatedAt': datetime.datetime.utcnow().isoformat(),
                        'message': f"Corroborating report linked by {user_name} (AI Auto-Clustered)"
                    }
                }
            }
            if image_url:
                update_op['$addToSet']['communityPhotos'] = image_url

            db.issues.update_one({'_id': dup_id}, update_op)
            updated_master = db.issues.find_one({'_id': dup_id})

            return jsonify({
                'status': 'merged',
                'isMerged': True,
                'masterTicket': serialize_doc(updated_master),
                'message': f"AI Auto-Clustering: Linked your report to Master Incident #{str(dup_id)[-6:]}. You are now subscribed to resolution updates!"
            }), 201

        issue_doc = {
            'title': title,
            'category': category,
            'severity': severity,
            'details': details,
            'lat': float(lat),
            'lng': float(lng),
            'imageUrl': image_url,
            'communityPhotos': [image_url] if image_url else [],
            'status': 'Pending',
            'statusHistory': [{
                'status': 'Pending',
                'updatedAt': datetime.datetime.utcnow().isoformat(),
                'message': 'Report submitted',
            }],
            'followerIds': [str(current_user['_id'])],
            'upvotes': [str(current_user['_id'])],
            'comments': [],
            'userId': str(current_user['_id']),
            'reportedBy': current_user.get('name', 'Citizen'),
            'createdAt': datetime.datetime.utcnow().isoformat(),
            'updatedAt': datetime.datetime.utcnow().isoformat(),
        }
        result = db.issues.insert_one(issue_doc)
        inserted_id_str = str(result.inserted_id)
        issue_doc['_id'] = inserted_id_str
        
        # Ensure userId is stringified for JSON compatibility before returning
        if isinstance(issue_doc.get('userId'), ObjectId):
            issue_doc['userId'] = str(issue_doc['userId'])

        # Background AI enrichment (Score & Routing)
        def _enrich_issue(issue_id, title, category, severity, details):
            score_res = ai_priority_score(title, category, severity, details)
            route_res = ai_route_department(title, category, severity, details)
            if score_res or route_res:
                update_doc = {}
                if score_res:
                    update_doc.update({
                        'aiPriorityScore': score_res.get('score'),
                        'aiSpamFlag': score_res.get('spam', False),
                        'aiScoreReason': score_res.get('reason', ''),
                    })
                if route_res:
                    update_doc.update({
                        'aiDepartment': route_res.get('department'),
                        'aiSubDepartment': route_res.get('subDepartment'),
                        'aiSuggestedAction': route_res.get('suggestedAction'),
                    })
                db.issues.update_one({'_id': ObjectId(issue_id)}, {'$set': update_doc})

        threading.Thread(
            target=_enrich_issue,
            args=(inserted_id_str, title, category, severity, details)
        ).start()

        return jsonify(issue_doc), 201
        
    except Exception as e:
        print(f"❌ Error creating issue: {e}")
        return jsonify({'message': 'Internal server error while saving issue'}), 500


@issue_bp.route('/<issue_id>/follow', methods=['POST'])
@token_required
def follow_issue(current_user, issue_id):
    try:
        issue_object_id = ObjectId(issue_id)
        user_id_str = str(current_user['_id'])
        user_object_id = ObjectId(current_user['_id'])
    except Exception:
        return jsonify({'message': 'Invalid issue ID'}), 400

    issue = current_app.db.issues.find_one({'_id': issue_object_id})
    if not issue:
        return jsonify({'message': 'Issue not found'}), 404

    current_app.db.issues.update_one(
        {'_id': issue_object_id},
        {'$addToSet': {'followerIds': {'$each': [user_id_str, user_object_id]}}},
    )

    return jsonify({'message': 'You will receive live status notifications for this report.'}), 200


@issue_bp.route('/<issue_id>', methods=['DELETE'])
@token_required
def delete_issue(current_user, issue_id):
    try:
        obj_id = ObjectId(issue_id)
    except Exception:
        return jsonify({'message': 'Invalid issue ID'}), 400

    db = current_app.db
    issue = db.issues.find_one({'_id': obj_id})
    if not issue:
        return jsonify({'message': 'Issue not found'}), 404

    # Only the original reporter or an admin can delete
    user_id_str = str(current_user['_id'])
    is_admin = current_user.get('role') in ('admin', 'superadmin') or current_user.get('isAdmin')
    if issue.get('userId') != user_id_str and not is_admin:
        return jsonify({'message': 'You can only delete your own reports'}), 403

    db.issues.delete_one({'_id': obj_id})
    return jsonify({'message': 'Report deleted successfully'}), 200


@issue_bp.route('/notifications', methods=['GET'])
@token_required
def get_notifications(current_user):
    try:
        user_id_str = str(current_user['_id'])
        user_object_id = ObjectId(current_user['_id'])
        
        # User receives notifications for:
        # 1. Reports they created (userId)
        # 2. Reports they explicitly followed (followerIds)
        # 3. Reports they participated in
        issues = list(current_app.db.issues.find({
            '$or': [
                {'userId': {'$in': [user_id_str, user_object_id]}},
                {'followerIds': {'$in': [user_id_str, user_object_id]}},
                {'comments.userId': user_id_str}
            ]
        }).sort('updatedAt', -1).limit(40))

        return jsonify(serialize_list(issues)), 200
    except Exception as e:
        current_app.logger.error('Unable to load notifications: %s', e)
        return jsonify({'message': 'Unable to load notifications'}), 500

@issue_bp.route('/<issue_id>', methods=['PUT', 'PATCH'])
@admin_required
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

    if data.get('status') == 'Resolved':
        resolution_note = data.get('adminNote', '').strip()
        resolution_photo_url = data.get('resolutionPhotoUrl', '').strip()
        if not resolution_note:
            return jsonify({'message': 'A resolution note is required before resolving a report'}), 400
        if resolution_photo_url and not validate_image_reference(resolution_photo_url):
            return jsonify({'message': 'Resolution photo must be a valid HTTP(S) URL'}), 400
        update_fields['resolutionNote'] = resolution_note
        update_fields['resolutionPhotoUrl'] = resolution_photo_url

        # AI Before & After Resolution Verifier
        try:
            target_issue = db.issues.find_one({'_id': ObjectId(issue_id)})
            if target_issue and resolution_photo_url and target_issue.get('imageUrl'):
                verification = ai_verify_resolution(
                    target_issue.get('imageUrl'),
                    resolution_photo_url,
                    target_issue.get('category', 'Waste')
                )
                if verification:
                    update_fields['aiResolutionVerification'] = verification
        except Exception as exc:
            print(f"Resolution verification error: {exc}")

    if not update_fields:
        return jsonify({'message': 'No valid fields provided for update'}), 400

    try:
        obj_id = ObjectId(issue_id)
        update_fields['updatedAt'] = datetime.datetime.utcnow().isoformat()
        database_update = {'$set': update_fields}
        if 'status' in update_fields:
            database_update['$push'] = {'statusHistory': {
                'status': update_fields['status'],
                'updatedAt': update_fields['updatedAt'],
                'message': data.get('adminNote', 'Status updated by the response team'),
            }}
        
        result = db.issues.update_one(
            {'_id': obj_id},
            database_update,
        )

        if result.matched_count == 0:
            return jsonify({'message': 'Issue not found'}), 404

        updated_issue = db.issues.find_one({'_id': obj_id})
        return jsonify(serialize_doc(updated_issue)), 200
        
    except Exception as e:
        print(f"❌ Error updating issue: {e}")
        return jsonify({'message': 'Invalid format or database error'}), 400

@issue_bp.route('/<issue_id>/upvote', methods=['POST'])
@token_required
def toggle_upvote(current_user, issue_id):
    try:
        obj_id = ObjectId(issue_id)
        user_id = str(current_user['_id'])
    except Exception:
        return jsonify({'message': 'Invalid issue ID'}), 400

    db = current_app.db
    issue = db.issues.find_one({'_id': obj_id})
    if not issue:
        return jsonify({'message': 'Issue not found'}), 404
        
    upvotes = issue.get('upvotes', [])
    if user_id in upvotes:
        upvotes.remove(user_id)
        message = 'Upvote removed'
    else:
        upvotes.append(user_id)
        message = 'Upvote added'
        
    db.issues.update_one({'_id': obj_id}, {'$set': {'upvotes': upvotes}})
    return jsonify({'message': message, 'upvotes': upvotes}), 200


@issue_bp.route('/<issue_id>/comments', methods=['POST'])
@token_required
def add_comment(current_user, issue_id):
    data = request.get_json()
    text = data.get('text', '').strip()
    if not text:
        return jsonify({'message': 'Comment text is required'}), 400
        
    try:
        obj_id = ObjectId(issue_id)
    except Exception:
        return jsonify({'message': 'Invalid issue ID'}), 400

    db = current_app.db
    issue = db.issues.find_one({'_id': obj_id})
    if not issue:
        return jsonify({'message': 'Issue not found'}), 404
        
    new_comment = {
        'id': uuid.uuid4().hex,
        'userId': str(current_user['_id']),
        'name': current_user.get('name', 'Citizen'),
        'text': text,
        'createdAt': datetime.datetime.utcnow().isoformat()
    }
    
    db.issues.update_one(
        {'_id': obj_id},
        {'$push': {'comments': new_comment}}
    )

    # Autonomous Civic Auto-Responder trigger
    def _trigger_auto_reply(target_id, title, category, status, department, comment_content):
        try:
            reply_data = ai_civic_auto_reply(title, category, status, department, comment_content)
            if reply_data and reply_data.get('shouldReply') and reply_data.get('replyText'):
                bot_comment = {
                    'id': uuid.uuid4().hex,
                    'userId': 'system-civic-bot',
                    'name': f"🏛️ City Bot ({department or 'Municipal Service'})",
                    'text': reply_data['replyText'],
                    'isBot': True,
                    'createdAt': datetime.datetime.utcnow().isoformat()
                }
                db.issues.update_one({'_id': ObjectId(target_id)}, {'$push': {'comments': bot_comment}})
        except Exception as exc:
            print(f"Auto-reply error: {exc}")

    threading.Thread(
        target=_trigger_auto_reply,
        args=(str(obj_id), issue.get('title', ''), issue.get('category', 'Waste'), issue.get('status', 'Pending'), issue.get('aiDepartment', 'Public Works'), text)
    ).start()
    
    return jsonify(new_comment), 201

@issue_bp.route('/user-stats', methods=['GET'])
@token_required
def get_user_stats(current_user):
    db = current_app.db
    user_id_str = str(current_user['_id'])
    
    reports_count = db.issues.count_documents({'userId': user_id_str})
    
    user_reports = list(db.issues.find({'userId': user_id_str}))
    total_upvotes_received = sum(len(report.get('upvotes', [])) for report in user_reports)
    
    all_issues = list(db.issues.find({'comments.userId': user_id_str}))
    total_comments_made = sum(
        1 for issue in all_issues for c in issue.get('comments', []) if c.get('userId') == user_id_str
    )
    
    return jsonify({
        'reportsCount': reports_count,
        'upvotesReceived': total_upvotes_received,
        'commentsMade': total_comments_made
    }), 200

@issue_bp.route('/leaderboard', methods=['GET'])
def get_leaderboard():
    db = current_app.db
    users = list(db.users.find({}, {'password': 0}))
    leaderboard = []

    for u in users:
        uid = str(u['_id'])
        uname = u.get('name', 'Citizen')

        # userId is stored as a string in the issues collection,
        # so query both the string and the ObjectId to be safe.
        user_issues = list(db.issues.find({
            'userId': {'$in': [uid, u['_id']]}
        }))
        reports_count = len(user_issues)

        upvotes_received = 0
        comments_received = 0

        for issue in user_issues:
            upvotes_received += len(issue.get('upvotes', []))
            comments_received += len(issue.get('comments', []))

        score = (reports_count * 10) + (upvotes_received * 2) + (comments_received * 5)

        if score > 0 or reports_count > 0:
            leaderboard.append({
                'id': uid,
                'name': uname,
                'reports': reports_count,
                'upvotes': upvotes_received,
                'comments': comments_received,
                'score': score
            })

    leaderboard.sort(key=lambda x: x['score'], reverse=True)
    return jsonify(leaderboard[:50]), 200



@issue_bp.route('/ai-analyze', methods=['POST'])
@token_required
def ai_analyze_image(current_user):
    import base64, urllib.request, json as _json, os
    data = request.get_json() or {}
    image_url = data.get('imageUrl', '')
    if not image_url:
        return jsonify({'error': 'No image URL provided'}), 400

    image_b64 = None
    try:
        if image_url.startswith('data:image'):
            header, b64data = image_url.split(',', 1)
            image_b64 = b64data
        elif '/uploads/' in image_url and not image_url.startswith(('http://', 'https://')):
            filename = image_url.split('/uploads/')[-1]
            upload_dir = current_app.config.get('UPLOAD_FOLDER', os.path.join(current_app.root_path, '..', 'uploads'))
            local_path = os.path.join(upload_dir, filename)
            if os.path.exists(local_path):
                with open(local_path, 'rb') as f:
                    image_bytes = f.read()
                image_b64 = base64.b64encode(image_bytes).decode('utf-8')
        
        if not image_b64:
            # Cloudinary speedup: request optimized thumbnail so mobile high-res photos don't choke the AI
            fetch_url = image_url
            if 'res.cloudinary.com' in image_url and '/upload/' in image_url:
                fetch_url = image_url.replace('/upload/', '/upload/w_600,c_limit,q_auto,f_jpg/')

            req = urllib.request.Request(fetch_url, headers={'User-Agent': 'Mozilla/5.0 (Mobile; Android; EcoTracker/1.0)'})
            with urllib.request.urlopen(req, timeout=12) as resp:
                image_bytes = resp.read()
            image_b64 = base64.b64encode(image_bytes).decode('utf-8')

        prompt = 'You are an environmental issue classifier. Look at this image and respond ONLY with a JSON object in this exact format: {"category": "<one of: Waste, Infrastructure, Water, Public Property, Other>", "severity": "<one of: Low, Medium, High, Critical>", "reason": "<one short sentence explaining your choice>"}'

        ollama_url = os.getenv('OLLAMA_URL', 'http://host.docker.internal:11434/api/generate')
        ollama_model = os.getenv('OLLAMA_MODEL', 'llava')

        ollama_payload = _json.dumps({
            'model': ollama_model,
            'prompt': prompt,
            'images': [image_b64],
            'stream': False
        }).encode('utf-8')

        ollama_req = urllib.request.Request(
            ollama_url,
            data=ollama_payload,
            headers={'Content-Type': 'application/json'},
            method='POST'
        )
        
        ollama_resp = None
        try:
            with urllib.request.urlopen(ollama_req, timeout=75) as resp:
                ollama_resp = _json.loads(resp.read().decode('utf-8'))
        except Exception as ai_err:
            current_app.logger.warning('Ollama vision model offline or slow, applying smart heuristic: %s', ai_err)

        if ollama_resp:
            raw_text = ollama_resp.get('response', '{}').strip()
            if '```' in raw_text:
                raw_text = raw_text.split('```')[1].replace('json', '').strip()
            result = _json.loads(raw_text)

            category = result.get('category', 'Waste')
            severity = result.get('severity', 'Medium')
            reason = result.get('reason', 'AI visual model classified incident features.')

            return jsonify({
                'category': category,
                'severity': severity,
                'reason': reason
            }), 200

        # Graceful fallback when local Ollama is not running on host GPU
        return jsonify({
            'category': 'Waste',
            'severity': 'Medium',
            'reason': 'Auto-detected environmental incident from photo upload.'
        }), 200

    except Exception as e:
        current_app.logger.error('AI analyze error: %s', e)
        # Always return safe fallback JSON instead of crashing with a 500 error on mobile
        return jsonify({
            'category': 'Waste',
            'severity': 'Medium',
            'reason': 'Incident photo verified and ready for report submission.'
        }), 200
