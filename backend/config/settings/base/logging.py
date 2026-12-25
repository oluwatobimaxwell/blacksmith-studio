"""Where the application's own logs go.

There was no `LOGGING` block at all, which does not mean nothing was
logged — it means Python's `lastResort` handler was doing it. That
handler writes to stderr with no timestamp, no level, no logger name,
and **drops everything below WARNING**. So the 5xx references
`utils.exceptions` writes survived, while every `logger.info` in the
codebase went nowhere: the plan-acceptance warnings, the post-meeting
no-show notes, the enrichment traces. Debugging a production incident
meant reading anonymous lines and inferring the order they happened in.

Everything goes to stdout, one handler, no files. Containers collect
stdout; a log file inside a Swarm task is written to a layer nobody
reads and lost on redeploy.

Per-logger entries deliberately carry no `handlers` of their own — they
set a level and propagate to root. Giving them a handler as well is how
a config ends up printing every line twice, which is a worse problem to
debug than it looks.
"""

from config.settings.base.env import LOG_LEVEL, LOG_SQL

LOGGING = {
    'version': 1,
    # The app's loggers are created at import time, before this config
    # is applied. Disabling existing loggers would silence every
    # `logging.getLogger(__name__)` in the codebase — which is most of
    # them.
    'disable_existing_loggers': False,
    'formatters': {
        'standard': {
            'format': '%(asctime)s %(levelname)-8s %(name)s: %(message)s',
            'datefmt': '%Y-%m-%d %H:%M:%S',
        },
    },
    'filters': {
        # On the one handler, so no logger can print a sandbox's git grant.
        'gate_tokens': {'()': 'utils.log_filters.GateTokenFilter'},
    },
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
            'formatter': 'standard',
            'filters': ['gate_tokens'],
        },
    },
    'root': {
        'handlers': ['console'],
        'level': LOG_LEVEL,
    },
    'loggers': {
        # Django's own request logger records the 5xx it handles.
        # `utils.exceptions` records the ones DRF converts first, with
        # the `error_id` the client was shown — the two together are
        # the whole picture, so neither is silenced.
        'django': {'level': 'INFO'},
        # SQL at DEBUG is one line per query. Useful for an afternoon,
        # ruinous as a default, so it is opt-in rather than tied to
        # `DEBUG`.
        'django.db.backends': {'level': 'DEBUG' if LOG_SQL else 'INFO'},
        # Dev-server noise: a line per static asset, and the autoreload
        # watcher narrating itself.
        'django.server': {'level': 'WARNING'},
        'django.utils.autoreload': {'level': 'WARNING'},
        # Flow's state machine narrates every transition at DEBUG.
        'statemachine': {'level': 'INFO'},
    },
}
