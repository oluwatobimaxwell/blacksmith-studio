"""
Production settings for Blacksmith Studio.

`DATABASES` is resolved by `base/database.py` from `DATABASE_URL`
(prefered) or the DB_* env vars — no override needed here.
"""

from urllib.parse import urlsplit

from django.core.exceptions import ImproperlyConfigured

from config.settings.base.__utils__ import csv, text
from config.settings.base.core import REDIS_CACHES, REDIS_CHANNEL_LAYERS
from config.settings.base.env import APPS_ALLOWED_HOSTS, GIT_GATE_URL, MODEL_GATE_URL, SECRET_KEY, SITE_URL
from config.settings.base.github import GITHUB_APP_SLUG, GITHUB_REDIRECT_URI, GITHUB_REDIRECT_URIS
from config.settings.base.payments import BILLING_MODE

DEBUG = False

# The default key is public, in this repository: sessions, password resets
# and signed tokens made with it can be forged by anyone who reads it.
if not SECRET_KEY or SECRET_KEY.startswith('django-insecure'):
    raise ImproperlyConfigured('DJANGO_SECRET_KEY must be set to a secret value in production.')

# GitHub sends people to the Setup URL of the App they install, so an
# install link addressing some other deployment's App lands them there.
# A self-hosted instance (usage mode) creates its App in the setup wizard,
# after it starts.
if not GITHUB_APP_SLUG and BILLING_MODE != 'usage':
    raise ImproperlyConfigured('GITHUB_APP_SLUG must name the production GitHub App.')


def _is_loopback(url: str) -> bool:
    return urlsplit(url).hostname in ('localhost', '127.0.0.1', '::1')


if _is_loopback(GITHUB_REDIRECT_URI):
    raise ImproperlyConfigured('GITHUB_REDIRECT_URI must be a public URL in production, not localhost.')

# A production sign-in may never be handed back to a local address.
GITHUB_REDIRECT_URIS = [uri for uri in GITHUB_REDIRECT_URIS if not _is_loopback(uri)]

ALLOWED_HOSTS = [
    *csv('DJANGO_ALLOWED_HOSTS'),
    # Its own address.
    urlsplit(SITE_URL).hostname,
    # The names sandboxes reach the gates by, on their own network.
    urlsplit(GIT_GATE_URL).hostname,
    urlsplit(MODEL_GATE_URL).hostname,
    *APPS_ALLOWED_HOSTS,
]

CSRF_TRUSTED_ORIGINS = csv('CSRF_TRUSTED_ORIGINS')

CORS_ALLOWED_ORIGINS = csv('CORS_ALLOWED_ORIGINS')
CORS_ALLOW_CREDENTIALS = True

# Channels backed by Redis so multiple workers share the same layer.
CHANNEL_LAYERS = REDIS_CHANNEL_LAYERS

# Redis-backed cache so counters that gate anonymous traffic (the
# marketing EM preview's turn + IP limits) are shared across workers.
# The default per-process LocMem cache would let each gunicorn worker
# hand out its own full allowance.
CACHES = REDIS_CACHES

# nginx terminates TLS and forwards the original scheme.
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
USE_X_FORWARDED_HOST = True

# Security headers
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = False
SECURE_SSL_REDIRECT = False  # nginx already 301s :80 → :443
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True

# Cross-subdomain cookie scope so the Vercel SPA shares sessions/CSRF
# with the API. Empty string keeps Django's default (host-only).
SESSION_COOKIE_DOMAIN = text('SESSION_COOKIE_DOMAIN') or None
CSRF_COOKIE_DOMAIN = text('CSRF_COOKIE_DOMAIN') or None
