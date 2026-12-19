"""
Foundational Django settings — apps, middleware, templates, ASGI/WSGI,
static, language/tz, and the project's `BASE_DIR` anchor.

Anything env-derived lives in `env.py`; this module is pure structure.
"""

from pathlib import Path

from config.settings.base.__utils__ import text

# Climb to the `backend/` directory. This file lives at
# `backend/config/settings/base/core.py`, so it's four `.parent`s up.
BASE_DIR = Path(__file__).resolve().parent.parent.parent.parent

INSTALLED_APPS = [
    # Daphne must come first so it owns the `runserver` command in
    # ASGI mode (so dev gets WS support out of the box).
    'daphne',
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    # Third party
    'channels',
    'rest_framework',
    'django_filters',
    'drf_spectacular',
    'drf_spectacular_sidecar',
    'corsheaders',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'pgvector.django',
    # Local apps
    'apps.users',
    'apps.projects',
    'apps.github',
    'apps.ai',
    'apps.sprints',
    'apps.organizations',
    'apps.billing',
    'apps.notifications',
    'apps.standups',
    'apps.connectors',
    'apps.studio_apps',
    'apps.security',
    'apps.comments',
    'apps.scaffolds',
    'apps.search',
    'apps.sandboxes',
    'apps.uploads',
    'apps.previews',
    'apps.machines',
    'apps.deployments',
    'apps.instance',
    # blacksmith:apps
]

ASGI_APPLICATION = 'config.asgi.application'
# The modules whose `websocket_urlpatterns` `config/asgi.py` serves, in the order they are tried.
WEBSOCKET_ROUTES = [
    'apps.realtime_v2.routing',
    'apps.realtime.routing',
    'apps.ai.routing',
    'apps.sprints.routing',
    'apps.machines.routing',
    'apps.deployments.routing',
    'apps.studio_apps.routing',
]
CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels.layers.InMemoryChannelLayer',
    },
}

# Shared by every process that sends or holds a socket. Development and
# production switch to it; tests keep the in-memory layer above.
#: Shared by every process: the web server, the workers and the sessions they run read each other's signals and
#: readings through it (`RunSignals`, a sandbox's last reading). The per-process default cache would keep each to
#: itself. Production and development both use it; tests keep the default.
REDIS_CACHES = {
    'default': {
        'BACKEND': 'django.core.cache.backends.redis.RedisCache',
        'LOCATION': text('REDIS_URL', 'redis://redis:6379/1'),
    },
}

REDIS_CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels_redis.core.RedisChannelLayer',
        'CONFIG': {
            'hosts': [text('REDIS_URL', 'redis://redis:6379/1')],
            # A tab that falls behind drops messages past this many, silently.
            'capacity': 1000,
            # Browsers renew their channels every twenty minutes; a socket
            # that died without leaving stops being sent to within the hour.
            'group_expiry': 3600,
        },
    },
}

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    # An outside app's origin is answered by its screens alone, never the API.
    'apps.studio_apps.middleware.AppScreensMiddleware',
    # WhiteNoise serves /static/ in every env. Production reads from
    # collected STATIC_ROOT with a manifest; development sets
    # WHITENOISE_USE_FINDERS so we don't have to run collectstatic on
    # the bind-mounted host directory.
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

# Tests give every new user a personal workspace, as signup used to; see
# `config/test_runner.py`.
TEST_RUNNER = 'config.test_runner.WorkspaceTestRunner'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
# Project-level static assets that don't belong to any single app
# (brand marks, shared illustrations, etc.). App-local `static/`
# folders are still auto-discovered by `APP_DIRS`; this dir is the
# home for cross-cutting assets so they can be referenced from
# anywhere — emails, admin overrides, future SSR pages — without
# pinning them to one domain app.
STATICFILES_DIRS = [BASE_DIR / 'static']

# Blacksmith Studio's name and logo, which emails about a team's workspace carry.
STUDIO_NAME = 'Blacksmith Studio'
STUDIO_WORDMARK = 'studio-wordmark.png'

# The product the main app is, which every other email carries.
PRODUCT_NAME = STUDIO_NAME
PRODUCT_WORDMARK = STUDIO_WORDMARK

# The address on every agent's profile: a real inbox people may write to.
AGENT_CONTACT_EMAIL = 'info@theblacksmith.studio'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
