"""`project_setup_incomplete_sweep` Celery task — daily nudge for
projects still in `setup_status=INCOMPLETE` more than 24h after
creation.

Per-project: one nudge per (user, project, day). Dispatch is
idempotent via `subject_id = '<YYYY-MM-DD>:<project_id>'`."""

from __future__ import annotations

import logging
from datetime import timedelta

from celery import shared_task
from django.utils import timezone

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.messaging.helpers import digest_subject_id
from apps.notifications.services import NotificationDispatcher
from apps.notifications.utils import project_notification_context

logger = logging.getLogger(__name__)


@shared_task(
    name='notifications.project_setup_incomplete_sweep',
    ignore_result=True,
)
def project_setup_incomplete_sweep() -> dict[str, int]:
    from apps.projects.models import Project
    from apps.projects.models.project import SetupStatus

    now = timezone.now()
    cutoff = now - timedelta(hours=24)
    today = digest_subject_id(now)

    candidates = (
        Project.objects
        .filter(setup_status=SetupStatus.INCOMPLETE, created_at__lt=cutoff)
        .select_related('user')
    )
    sent = 0
    from apps.projects.services.project_workers import ProjectWorkers

    for project in candidates:
        # Whoever is setting it up: on a managed project the applicant,
        # and nobody until one has joined.
        owner = ProjectWorkers.primary(project)
        if owner is None:
            continue
        NotificationDispatcher().dispatch(
            user=owner,
            event=NotificationEvent.PROJECT_SETUP_INCOMPLETE_NUDGE,
            subject_id=f'{today}:{project.pk}',
            context=project_notification_context(project, date=today),
        )
        sent += 1
    return {'projects_nudged': sent}
