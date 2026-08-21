from flask_limiter import Limiter
from flask_limiter.util import get_remote_address


# Uses Redis when REDIS_URL is configured, and memory storage for local development.
limiter = Limiter(key_func=get_remote_address, default_limits=[])
