"""Celery application instance.

Used by:
  - the `celery -A config worker` process (background task execution),
  - the `celery -A config beat` process (periodic scheduler),
  - and Django itself, which imports `celery_app` at startup so the
    `@shared_task` decorator can register tasks against the right app.

Concrete tasks live in each Django app's `tasks.py` (e.g.
`apps/ai/tasks.py`); Celery auto-discovers them via `INSTALLED_APPS`.
"""

import os

from celery import Celery


os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

celery_app = Celery('blacksmith')

# Pull every setting prefixed with `CELERY_` from Django settings, so we
# configure Celery through the same env-driven settings pipeline as the
# rest of the project.
celery_app.config_from_object('django.conf:settings', namespace='CELERY')

# Auto-discover `tasks.py` modules under every app in INSTALLED_APPS.
celery_app.autodiscover_tasks()
