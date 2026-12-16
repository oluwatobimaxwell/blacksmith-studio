"""`SprintReads` — what the other parts read: a sprint's open tasks, that it is a real sprint, and its code."""

from __future__ import annotations

from utils.codes import derive_code, unique_code

from apps.projects.models import Project

from apps.sprints.models import (
    CLOSED_STATUSES,
    Sprint,
    Task,
)
from apps.sprints.services.exceptions import (
    SprintTransitionError,
)

__all__ = ['SprintReads']


class SprintReads:
    """Part of `SprintService`: what the other parts read: a sprint's open tasks, that it is a real sprint, and its code."""

    @staticmethod
    def open_tasks_for(sprint: Sprint) -> list[Task]:
        """Work still outstanding — used by `complete_sprint` and the
        carry-over flow. Cancelled tasks are closed, not open: they
        must not follow the apprentice into the next sprint."""
        return list(
            sprint.tasks
            .exclude(status__in=CLOSED_STATUSES)
            .order_by('order', 'created_at'),
        )

    @staticmethod
    def _require_sprint(sprint: Sprint) -> None:
        """The backlog is where tasks wait, not a sprint: it never starts,
        ends, is edited, archived or deleted."""
        if sprint.is_backlog:
            raise SprintTransitionError('The backlog is where tasks wait, not a sprint, so it cannot be changed like one.')

    @staticmethod
    def _resolve_sprint_code(
        project: Project, code: str, name: str, number: int,
    ) -> str:
        """Caller code wins; otherwise derive from name with a number-
        based fallback (`S14`, `S15`…) so we never store empty codes."""
        if code:
            return code
        derived = derive_code(name, max_length=6) or f'S{number:02d}'

        def _exists(candidate: str) -> bool:
            # The backlog's code too: codes are unique across every sprint row of the project.
            return Sprint.with_backlog.filter(
                project=project, code=candidate,
            ).exists()

        return unique_code(derived, exists=_exists, max_length=12)
