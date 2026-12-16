"""`SprintFollowUps` — who is told when a sprint ends."""

from __future__ import annotations

from apps.sprints.models import (
    Sprint,
)

__all__ = ['SprintFollowUps']


class SprintFollowUps:
    """Part of `SprintService`: who is told when a sprint ends."""

    @staticmethod
    def _notify_sprint_completed(sprint: Sprint) -> None:
        """Wake every project member once a sprint flips to COMPLETED —
        it's the shared board they all worked. Dispatch is idempotent
        per (user, event, sprint_id)."""
        from apps.notifications.enums import NotificationEvent
        from apps.notifications.services import NotificationService

        if not sprint.project_id:
            return
        NotificationService().notify_project_members(
            project=sprint.project,
            event=NotificationEvent.SPRINT_COMPLETED,
            context={
                'project_id': sprint.project_id,
                'sprint_id': sprint.id,
            },
        )
