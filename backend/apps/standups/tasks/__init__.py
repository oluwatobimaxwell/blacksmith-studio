"""Celery task surface for the standups pipeline. Imported by Celery's
`autodiscover_tasks()` so every `@shared_task` here registers.

Delivery lives in `apps.notifications.tasks.morning_digest` — the
overnight summaries are now one section of a single morning email, so
the send is owned by the app that owns the digest.
"""

from .generation_tick import generation_tick
from .plan_org_generation import plan_org_generation
from .prompt_tick import prompt_tick
from .summarize_project_day import summarize_project_day

__all__ = [
    'generation_tick',
    'plan_org_generation',
    'prompt_tick',
    'summarize_project_day',
]
