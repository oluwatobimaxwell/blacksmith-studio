"""Celery task wrapper for bringing a project's clone up to date after a push.

On the `codebase` queue, the one place `/workspace` is writable. Lighter
than `run_sandbox_build`: it fetches every branch and nothing else, so a
branch the studio searches is the one just pushed, without touching the
project's setup record.
"""

from __future__ import annotations

import logging

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(name='ai.codebase_refresh.run', queue='codebase', soft_time_limit=300, time_limit=330)
def run_codebase_refresh(project_id: str) -> bool:
    """Fetch the project's clone. False when there is no clone to fetch, or another job holds it and is fetching."""
    from apps.projects.models import Project
    from apps.projects.services.codebase_events import CodebaseEvents
    from services.developer import ProjectSandboxDev, RepoUnavailable

    project = Project.objects.filter(pk=project_id).first()
    if project is None or not (ProjectSandboxDev.checkout_for(project.pk) / '.git').exists():
        return False
    try:
        refreshed = bool(ProjectSandboxDev(project).sync())
    except RepoUnavailable as exc:
        logger.warning('codebase refresh: could not reach the repository for project=%s — %s', project_id, exc)
        return False
    # What was read off the checkout, such as the docs kept in the repository, is read again.
    if refreshed:
        CodebaseEvents.snapshot_changed(project.pk)
    return refreshed
