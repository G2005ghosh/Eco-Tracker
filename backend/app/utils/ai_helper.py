"""
AI Helper Module — Shared Ollama LLaVA integration for all AI features.

Provides helper functions that communicate with the local Ollama instance
to power: Priority Scoring, Sentiment Analysis, Duplicate Detection,
and Smart Department Routing.
"""

import json
import logging
import urllib.request
import urllib.error

import os

logger = logging.getLogger(__name__)

OLLAMA_URL = os.getenv('OLLAMA_URL', 'http://localhost:11434/api/generate')
OLLAMA_MODEL = os.getenv('OLLAMA_MODEL', 'llava')
OLLAMA_TIMEOUT = 45  # seconds

DEPARTMENTS = [
    'Sanitation', 'Water Works', 'Public Works', 'Electrical',
    'Parks & Recreation', 'Environmental', 'Traffic & Roads',
    'General Administration',
]


def _ask_ollama(prompt, images=None):
    """Send a prompt to the local Ollama instance and return parsed JSON.

    Returns ``None`` when Ollama is unreachable (production) or the
    model hasn't been pulled yet.
    """
    payload = {
        'model': OLLAMA_MODEL,
        'prompt': prompt,
        'stream': False,
    }
    if images:
        payload['images'] = images

    try:
        req = urllib.request.Request(
            OLLAMA_URL,
            data=json.dumps(payload).encode('utf-8'),
            headers={'Content-Type': 'application/json'},
            method='POST',
        )
        with urllib.request.urlopen(req, timeout=OLLAMA_TIMEOUT) as resp:
            body = json.loads(resp.read().decode('utf-8'))
    except urllib.error.URLError as exc:
        if isinstance(getattr(exc, 'reason', None), ConnectionRefusedError):
            logger.info('Ollama is not running — skipping AI analysis.')
            return None
        logger.warning('Ollama URLError: %s', exc)
        return None
    except urllib.error.HTTPError as exc:
        logger.warning('Ollama HTTP %s: %s', exc.code, exc.reason)
        return None
    except Exception as exc:
        logger.warning('Ollama unexpected error: %s', exc)
        return None

    raw = body.get('response', '').strip()

    # Strip markdown code fences if present
    if '```' in raw:
        raw = raw.split('```')[1]
        if raw.lower().startswith('json'):
            raw = raw[4:]
        raw = raw.strip()

    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        logger.warning('Ollama returned non-JSON: %s', raw[:200])
        return None


# ──────────────────────────────────────────────
# Feature 1: AI Priority Scoring (Anti-Spam)
# ──────────────────────────────────────────────

def ai_priority_score(title, category, severity, details=None):
    """Score an issue 1-10 for legitimacy/priority and flag spam.

    Returns dict ``{score, spam, reason}`` or ``None`` on failure.
    """
    details_text = ''
    if isinstance(details, dict):
        details_text = ', '.join(f'{k}: {v}' for k, v in details.items() if v)

    prompt = (
        'You are a municipal issue priority classifier. '
        'Evaluate this citizen report and respond ONLY with a JSON object.\n\n'
        f'Title: {title}\n'
        f'Category: {category}\n'
        f'Severity reported by citizen: {severity}\n'
        f'Details: {details_text or "None"}\n\n'
        'Return JSON: {"score": <integer 1-10 where 10 is highest priority>, '
        '"spam": <true if this looks like spam, a joke, or gibberish, false otherwise>, '
        '"reason": "<one sentence explaining your score>"}'
    )
    return _ask_ollama(prompt)


# ──────────────────────────────────────────────
# Feature 2: AI Sentiment Summary
# ──────────────────────────────────────────────

def ai_sentiment_summary(title, comments):
    """Summarize community sentiment from a list of comment texts.

    Returns dict ``{sentiment, summary, urgency}`` or ``None``.
    """
    if not comments or len(comments) < 3:
        return None

    comment_block = '\n'.join(
        f'- {c.get("name", "Citizen")}: {c.get("text", "")}'
        for c in comments[:20]  # cap at 20 to avoid prompt overflow
    )

    prompt = (
        'You are a community sentiment analyzer for a municipal issue tracker.\n\n'
        f'Issue title: {title}\n\n'
        f'Community comments ({len(comments)} total):\n{comment_block}\n\n'
        'Summarize the overall community sentiment in 1-2 sentences. '
        'Return ONLY a JSON object: '
        '{"sentiment": "<positive|negative|neutral|mixed>", '
        '"summary": "<1-2 sentence summary of community feeling>", '
        '"urgency": "<low|medium|high>"}'
    )
    return _ask_ollama(prompt)


# ──────────────────────────────────────────────
# Feature 3: Semantic Duplicate Detection
# ──────────────────────────────────────────────

def ai_semantic_duplicate_check(new_title, existing_issues):
    """Check if a new issue semantically matches any existing issues.

    ``existing_issues`` should be a list of dicts with ``id`` and ``title``.
    Returns dict ``{duplicateOf, confidence, reason}`` or ``None``.
    """
    if not existing_issues:
        return None

    issues_block = '\n'.join(
        f'- ID: {iss["id"]}, Title: "{iss["title"]}"'
        for iss in existing_issues[:10]  # cap at 10
    )

    prompt = (
        'You are a duplicate issue detector for a municipal issue tracker.\n\n'
        f'New issue title: "{new_title}"\n\n'
        f'Existing open issues nearby:\n{issues_block}\n\n'
        'Determine if the new issue is a duplicate of any existing issue. '
        'Two issues are duplicates if they describe the SAME real-world problem, '
        'even if worded differently (e.g., "broken pipe leaking" = "water pipe burst").\n\n'
        'Return ONLY a JSON object: '
        '{"duplicateOf": "<ID of matching issue or null if no match>", '
        '"confidence": <0-100>, '
        '"reason": "<one sentence explanation>"}'
    )
    result = _ask_ollama(prompt)
    if result and result.get('duplicateOf') in ('null', 'None', ''):
        result['duplicateOf'] = None
    return result


# ──────────────────────────────────────────────
# Feature 4: Smart Department Routing
# ──────────────────────────────────────────────

def ai_route_department(title, category, severity, details=None):
    """Assign the issue to the correct municipal department.

    Returns dict ``{department, subDepartment, suggestedAction, estimatedResolutionDays}``
    or ``None``.
    """
    details_text = ''
    if isinstance(details, dict):
        details_text = ', '.join(f'{k}: {v}' for k, v in details.items() if v)

    dept_list = ', '.join(DEPARTMENTS)

    prompt = (
        'You are a municipal issue routing AI. '
        'Assign this citizen report to the correct government department.\n\n'
        f'Title: {title}\n'
        f'Category: {category}\n'
        f'Severity: {severity}\n'
        f'Details: {details_text or "None"}\n\n'
        f'Available departments: {dept_list}\n\n'
        'Return ONLY a JSON object: '
        '{"department": "<one from the list above>", '
        '"subDepartment": "<specific sub-unit if applicable, or empty string>", '
        '"suggestedAction": "<one sentence recommended action>", '
        '"estimatedResolutionDays": <integer estimate>}'
    )
    return _ask_ollama(prompt)
