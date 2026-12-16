"""`ProjectBriefingService` — the newest briefing for a project, whether it has gone stale, and writing a fresh one."""

from __future__ import annotations

from datetime import timedelta
from typing import TYPE_CHECKING, Any

from django.core.cache import cache
from django.utils import timezone

from apps.projects.models import ProjectBriefing
from apps.projects.services.project_briefing.facts import BriefingFactsCollector
from apps.projects.services.project_briefing.writer import BriefingWriter

if TYPE_CHECKING:
    from apps.projects.models import Project

__all__ = ['ProjectBriefingService']


class ProjectBriefingService:
    """A briefing is good for half a day. Asking for a fresh one queues it once: while one is being written, asking
    again is a no-op, so a page opened by the whole team writes one briefing, not one each."""

    STALE_AFTER = timedelta(hours=12)
    #: How long a queued write holds the project's lock: past the task's own time limit, so a crashed write frees it.
    LOCK_SECONDS = 180

    def __init__(self, collector: BriefingFactsCollector | None = None, writer: BriefingWriter | None = None) -> None:
        self._collector = collector or BriefingFactsCollector()
        self._writer = writer or BriefingWriter()

    @staticmethod
    def latest(project: 'Project') -> ProjectBriefing | None:
        return project.briefings.order_by('-created_at').first()

    def is_stale(self, briefing: ProjectBriefing | None) -> bool:
        return briefing is None or timezone.now() - briefing.created_at > self.STALE_AFTER

    def state(self, project: 'Project') -> dict[str, Any]:
        """The newest briefing, whether it is stale, and whether a fresh one is being written: what the page reads."""
        briefing = self.latest(project)
        return {'briefing': briefing, 'is_stale': self.is_stale(briefing), 'is_refreshing': self.is_refreshing(project)}

    @staticmethod
    def is_refreshing(project: 'Project') -> bool:
        return cache.get(ProjectBriefingService._lock_key(project)) is not None

    def request_refresh(self, *, project: 'Project', user: Any) -> bool:
        """Queue a fresh briefing for `project` on `user`'s credits. False when one is already being written."""
        from apps.projects.tasks import refresh_project_briefing

        if not cache.add(self._lock_key(project), str(user.pk), timeout=self.LOCK_SECONDS):
            return False
        refresh_project_briefing.delay(str(project.pk), user.pk)
        return True

    def refresh(self, *, project: 'Project', user: Any) -> ProjectBriefing | None:
        """Write and keep a fresh briefing. None when there is nothing to brief on or the EM wrote nothing."""
        try:
            facts = self._collector.collect(project)
            if facts.is_quiet:
                return None
            draft = self._writer.write(project=project, user=user, facts=facts)
            if draft is None:
                return None
            return ProjectBriefing.objects.create(
                project=project,
                body=draft.body,
                facts=facts.to_dict(),
                generated_by_agent=draft.agent_slug,
                generated_by_model=draft.model_id,
            )
        finally:
            cache.delete(self._lock_key(project))

    @staticmethod
    def _lock_key(project: 'Project') -> str:
        return f'project-briefing-refresh:{project.pk}'
