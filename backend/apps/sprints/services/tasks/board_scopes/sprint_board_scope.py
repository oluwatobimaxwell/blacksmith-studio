from __future__ import annotations

from django.db.models import Q, QuerySet

from apps.sprints.models import BOARD_STATUSES, Task
from apps.sprints.services.tasks.board_scopes.board_scope import BoardScope
from apps.sprints.utils.task_ordering import TaskOrdering


class SprintBoardScope(BoardScope):
    """A sprint's board: every ticket on a lane, lane by lane."""

    def shown(self) -> Q:
        return Q(status__in=BOARD_STATUSES)

    def ordered(self, tasks: QuerySet[Task]) -> QuerySet[Task]:
        return TaskOrdering.ordered(tasks)
