"""The database: `DATABASE_URL`, else the `DB_*` settings, else a local SQLite file."""

import dj_database_url

from config.settings.base.core import BASE_DIR
from config.settings.base.env import (
    DATABASE_URL,
    DB_CONN_MAX_AGE,
    DB_HOST,
    DB_NAME,
    DB_PASSWORD,
    DB_PORT,
    DB_TRANSACTION_POOLER,
    DB_USER,
    ROLE,
)

# Under ASGI each request runs on its own thread, so a kept connection is
# never reused and piles up until Postgres refuses new clients.
_CONN_MAX_AGE = 0 if ROLE == 'web' else DB_CONN_MAX_AGE

if DATABASE_URL:
    DATABASES = {
        'default': dj_database_url.parse(DATABASE_URL),
    }
elif DB_NAME:
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.postgresql',
            'NAME': DB_NAME,
            'USER': DB_USER,
            'PASSWORD': DB_PASSWORD,
            'HOST': DB_HOST,
            'PORT': DB_PORT,
        },
    }
else:
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / 'db.sqlite3',
            # The backend and the worker both write; WAL and IMMEDIATE stop
            # "database is locked" races.
            'OPTIONS': {
                'timeout': 20,
                'transaction_mode': 'IMMEDIATE',
                'init_command': (
                    'PRAGMA journal_mode=WAL;'
                    'PRAGMA synchronous=NORMAL;'
                ),
            },
        },
    }


# A kept connection can be closed from the far end, so it is checked
# before reuse. `dj_database_url` turns that check off, hence set here.
if 'postgresql' in DATABASES['default']['ENGINE']:
    _default = DATABASES['default']
    # Shows in `pg_stat_activity` which process holds each connection.
    _default.setdefault('OPTIONS', {})['application_name'] = f'blacksmith-{ROLE}'
    if DB_TRANSACTION_POOLER:
        # Transaction pooling can switch the server connection mid-session,
        # which prepared statements and named cursors don't survive.
        _default['CONN_MAX_AGE'] = 0
        _default['DISABLE_SERVER_SIDE_CURSORS'] = True
        _default['OPTIONS']['prepare_threshold'] = None
    else:
        _default['CONN_MAX_AGE'] = _CONN_MAX_AGE
        _default['CONN_HEALTH_CHECKS'] = _CONN_MAX_AGE > 0
