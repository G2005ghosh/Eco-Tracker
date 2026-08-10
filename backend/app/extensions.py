import re
import time
from collections import defaultdict
from functools import wraps

from flask import jsonify, request


class SimpleLimiter:
    """Small dependency-free limiter for local and single-process deployments."""

    def __init__(self):
        self.requests = defaultdict(list)

    def init_app(self, _app):
        return None

    def limit(self, rule):
        match = re.match(r'^(\d+) per (minute|hour)$', rule)
        if not match:
            raise ValueError('Rate limit must look like "5 per minute" or "10 per hour"')

        maximum = int(match.group(1))
        window = 60 if match.group(2) == 'minute' else 3600

        def decorator(function):
            @wraps(function)
            def wrapped(*args, **kwargs):
                now = time.monotonic()
                key = f'{request.remote_addr}:{request.endpoint}'
                recent = [stamp for stamp in self.requests[key] if now - stamp < window]

                if len(recent) >= maximum:
                    self.requests[key] = recent
                    return jsonify({
                        'error': 'Too many requests',
                        'message': 'Please wait before trying again.'
                    }), 429, {'Retry-After': str(window)}

                recent.append(now)
                self.requests[key] = recent
                return function(*args, **kwargs)

            return wrapped

        return decorator


limiter = SimpleLimiter()
