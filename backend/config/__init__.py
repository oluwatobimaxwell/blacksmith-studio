"""Import the Celery app at Django startup so `@shared_task` finds it."""

from .celery import celery_app

__all__ = ['celery_app']
