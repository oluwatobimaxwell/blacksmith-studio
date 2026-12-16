"""`SprintLookup` — sprints, tasks and assignees scoped to the caller."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any
from uuid import UUID

from apps.sprints.models import Sprint, Task

from studio.agent.tools.base import ToolResult

if TYPE_CHECKING:
    from studio.agent.tools.base import StudioContext

__all__ = ['SprintLookup']


class SprintLookup:
    """Project-scoped lookups, so a tool call can't reach into another
    user's data. A miss returns `None` and the caller writes the refusal."""

    @staticmethod
    def sprint_for(ctx: 'StudioContext', sprint_id: str | UUID) -> Sprint | None:
        if ctx.project is None:
            return None
        return (
            Sprint.objects
            .filter(pk=sprint_id, project=ctx.project)
            .committed()
            .first()
        )

    @staticmethod
    def task_for(ctx: 'StudioContext', task_id: str | UUID) -> Task | None:
        if ctx.project is None:
            return None
        return (
            Task.objects
            .filter(pk=task_id, sprint__project=ctx.project)
            .select_related('sprint')
            .first()
        )

    @staticmethod
    def assignee_user_id(
        ctx: 'StudioContext', raw: Any,
    ) -> tuple[str | None, ToolResult | None]:
        """Resolve `"me"`, a name, an email or an id to an assignee id, or
        the refusal the agent relays.

        Empty means `(None, None)`: the caller decides the default. Someone
        in the org but not on this project, ambiguous or unknown gets a
        fail explaining why, never a silent mis-assignment.
        """
        from apps.ai.services.assignee_resolver import AssigneeResolver

        result = AssigneeResolver().resolve(
            acting_user=ctx.user, project=ctx.project, raw=raw,
        )
        if result.unspecified:
            return None, None
        if result.is_member:
            return result.user_id, None
        return None, ToolResult.refused(result.reason, result.message)
