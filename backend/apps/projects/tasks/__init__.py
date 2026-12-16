"""Celery task surface for projects. Imported by Celery's `autodiscover_tasks()` so every `@shared_task` here
registers."""

from .briefing import refresh_project_briefing

__all__ = ['refresh_project_briefing']
