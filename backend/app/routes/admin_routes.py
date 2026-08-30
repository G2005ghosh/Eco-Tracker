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


# ──────────────────────────────────────────────
# Autonomous SLA Watchdog & Escalation Engine
# ──────────────────────────────────────────────

SLA_THRESHOLDS_HOURS = {
    'Critical': 12,
    'High': 24,
    'Medium': 48,
    'Low': 72
}

@admin_bp.route('/run-sla-watchdog', methods=['POST'])
@admin_required
def run_sla_watchdog(current_user):
    db = current_app.db
    now = datetime.datetime.utcnow()
    open_issues = list(db.issues.find({'status': {'$ne': 'Resolved'}}))
    
    escalated_count = 0
    breached_issues = []

    for issue in open_issues:
        created_at_str = issue.get('createdAt')
        if not created_at_str:
            continue
        try:
            created_at = datetime.datetime.fromisoformat(created_at_str.replace('Z', '+00:00'))
            if created_at.tzinfo:
                created_at = created_at.replace(tzinfo=None)
        except ValueError:
            continue

        age_hours = (now - created_at).total_seconds() / 3600.0
        severity = issue.get('severity', 'Medium')
        max_allowed = SLA_THRESHOLDS_HOURS.get(severity, 48)

        if age_hours > max_allowed:
            escalated_count += 1
            breached_issues.append({
                'id': str(issue['_id']),
                'title': issue.get('title'),
                'severity': severity,
                'ageHours': round(age_hours, 1),
                'slaTargetHours': max_allowed
            })

            # Autonomous Auto-Escalation
            update_data = {
                'slaBreached': True,
                'slaBreachHours': round(age_hours, 1),
                'severity': 'Critical',  # Auto-escalate to Critical priority
                'updatedAt': now.isoformat()
            }
            db.issues.update_one(
                {'_id': issue['_id']},
                {
                    '$set': update_data,
                    '$push': {'statusHistory': {
                        'status': issue.get('status', 'Pending'),
                        'updatedAt': now.isoformat(),
                        'message': f"🚨 Autonomous SLA Watchdog: Ticket overdue by {round(age_hours - max_allowed, 1)}h. Priority auto-escalated to CRITICAL."
                    }}
                }
            )

    return jsonify({
        'message': f'SLA Watchdog scan complete. {escalated_count} overdue issues escalated.',
        'escalatedCount': escalated_count,
        'breachedIssues': breached_issues
    }), 200


@admin_bp.route('/sla-status', methods=['GET'])
@admin_required
def get_sla_status(current_user):
    db = current_app.db
    open_count = db.issues.count_documents({'status': {'$ne': 'Resolved'}})
    breached_count = db.issues.count_documents({'status': {'$ne': 'Resolved'}, 'slaBreached': True})
    
    compliance_rate = round(((open_count - breached_count) / max(open_count, 1)) * 100, 1)
    
    return jsonify({
        'totalOpenIssues': open_count,
        'slaBreachedCount': breached_count,
        'slaComplianceRate': compliance_rate
    }), 200
