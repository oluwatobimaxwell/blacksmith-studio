from __future__ import annotations

from django.db.models import Q, QuerySet

from apps.sprints.models import Task
from apps.sprints.services.tasks.board_scopes.board_scope import BoardScope


class FlowBoardScope(BoardScope):
    """A Flow board, as `FlowBoard` shows it."""

    def shown(self) -> Q:
        from apps.sprints.flow.services import FlowBoard

        return FlowBoard.shown()

    def ordered(self, tasks: QuerySet[Task]) -> QuerySet[Task]:
        from apps.sprints.flow.services import FlowBoard

        return FlowBoard.ordered(tasks)
