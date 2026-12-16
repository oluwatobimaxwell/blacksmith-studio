"""`standups.prompt_tick` — hourly: ask the standup where it is morning."""

from __future__ import annotations

from celery import shared_task
from django.utils import timezone


@shared_task(name='standups.prompt_tick', ignore_result=True)
def prompt_tick() -> dict[str, int]:
    from apps.standups.services import StandupPrompter

    return {'asked': StandupPrompter().run(timezone.now())}
