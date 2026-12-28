"""`DraftRefusal` — why a Flow ticket's intent or spec could not be written or approved, as the agent is told it."""

from __future__ import annotations

from rest_framework.exceptions import PermissionDenied

from apps.sprints.services import TaskMutationError

from studio.agent.tools.base import ToolResult

__all__ = ['DraftRefusal']


class DraftRefusal:
    #: What writing or approving a draft raises when it refuses.
    CAUGHT = (TaskMutationError, PermissionDenied)

    @staticmethod
    def of(exc: Exception) -> ToolResult:
        return ToolResult.refused('invalid_operation', str(exc.detail if isinstance(exc, PermissionDenied) else exc))
