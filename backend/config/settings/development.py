"""
Development settings for blacksmith-experience.

Database resolution lives in `base/database.py`: with no DB env vars
set, that module falls through to SQLite at `<BASE_DIR>/db.sqlite3`,
which is what dev wants.
"""

from urllib.parse import urlsplit

from config.settings.base.__utils__ import csv, flag, running_tests, text
from config.settings.base.core import REDIS_CACHES, REDIS_CHANNEL_LAYERS
from config.settings.base.env import GIT_GATE_URL, MODEL_GATE_URL

# Off unless explicitly asked for. Everything that is not production
# loads this file — including staging, which is internet-facing on a
# real domain. A hardcoded `True` there meant any unhandled exception
# rendered a full traceback (local variables, settings, SQL) to
# whoever triggered it. Local dev opts in via compose.
DEBUG = flag('DJANGO_DEBUG')

# Read, not wide open. Staging loads this file and is internet-facing,
# where `['*']` disables Host-header validation entirely. Both compose
# files already supply this variable; the default is only what a bare
# `manage.py runserver` on a laptop needs.
ALLOWED_HOSTS = [
    *csv('DJANGO_ALLOWED_HOSTS', default=('localhost', '127.0.0.1')),
    # The names sandboxes reach the gates by, on their own network.
    urlsplit(GIT_GATE_URL).hostname,
    urlsplit(MODEL_GATE_URL).hostname,
]

CSRF_TRUSTED_ORIGINS = csv('CSRF_TRUSTED_ORIGINS')

# Let WhiteNoise serve static files via Django's staticfiles finders
# in dev — no collectstatic needed. The docker-compose bind-mount of
# ./backend over /app would otherwise shadow the image's collected
# STATIC_ROOT, breaking /static/ requests.
WHITENOISE_USE_FINDERS = True
WHITENOISE_AUTOREFRESH = True

# Named origins rather than all of them. `CORS_ALLOW_ALL_ORIGINS` with
# credentials means any site a logged-in user visits can call this API
# as them — fine against a laptop, not against a public staging host
# sharing these settings. Local dev can still opt in explicitly.
CORS_ALLOW_ALL_ORIGINS = flag('CORS_ALLOW_ALL_ORIGINS')
CORS_ALLOWED_ORIGINS = csv(
    'CORS_ALLOWED_ORIGINS',
    default=('http://localhost:5173', 'http://localhost:3000'),
)
CORS_ALLOW_CREDENTIALS = True

if not running_tests():
    CHANNEL_LAYERS = REDIS_CHANNEL_LAYERS
    CACHES = REDIS_CACHES


# The App local development installs, when the environment names none.
# Development only: production must name its own (see production.py).
GITHUB_APP_SLUG = text('GITHUB_APP_SLUG', 'lars-blacksmith-experience')
