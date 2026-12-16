"""`projects.refresh_project_briefing` — the EM writes a project's briefing away from the request that asked."""

from __future__ import annotations

from celery import shared_task

from apps.ai.framework.models.providers.base import ProviderUnavailableError


@shared_task(
    name='projects.refresh_project_briefing',
    ignore_result=True,
    autoretry_for=(ProviderUnavailableError,),
    retry_backoff=True,
    max_retries=2,
    soft_time_limit=90,
    time_limit=120,
)
def refresh_project_briefing(project_id: str, user_id: int) -> None:
    from apps.users.models import CustomUser

    from apps.projects.models import Project
    from apps.projects.services import ProjectBriefingService

    project = Project.objects.filter(pk=project_id).first()
    user = CustomUser.objects.filter(pk=user_id).first()
    if project is None or user is None:
        return
    ProjectBriefingService().refresh(project=project, user=user)
