"""`ProjectProgress` — the one read behind every count and date Home
shows."""

from __future__ import annotations

from apps.projects.services.project_progress.current_sprint_progress import CurrentSprintProgress

__all__ = ['ProjectProgress']


class ProjectProgress:
    def __init__(self, project, user) -> None:
        self.project = project
        self.user = user

    def read(self) -> dict:
        return {'has_open_pr': self._has_open_pr(), 'current_sprint': self._current_sprint()}

    def _current_sprint(self) -> dict | None:
        from apps.sprints.models import Sprint, SprintStatus

        sprint = (
            Sprint.objects
            .filter(project=self.project, status=SprintStatus.ACTIVE)
            .order_by('-started_at', '-number')
            .first()
        )
        return CurrentSprintProgress(sprint).read() if sprint else None

    def _has_open_pr(self) -> bool:
        """A PR on one of the reader's tasks that has not landed yet."""
        from apps.sprints.models import CLOSED_STATUSES, Task

        return (
            Task.objects
            .filter(sprint__project=self.project, assignee_user=self.user)
            .exclude(github_pr_url='')
            .exclude(status__in=CLOSED_STATUSES)
            .exists()
        )
