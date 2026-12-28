from __future__ import annotations

from apps.sprints.models import Task
from apps.sprints.services.tasks.board_scopes.board_scopes import BoardScopes
from apps.sprints.services.tasks.neighbours import Neighbours


class TaskNeighbours:
    """The tickets either side of one on its board, in the order the board shows them, so a ticket can step to the
    next without its list. None at an end, and on both sides for a ticket the board doesn't show."""

    FIELDS = ('id', 'code', 'title', 'status')

    def of(self, task: Task) -> Neighbours:
        scope = BoardScopes.of(task)
        board = list(scope.ordered(Task.objects.filter(scope.shown(), sprint_id=task.sprint_id)).only(*self.FIELDS))
        at = next((i for i, other in enumerate(board) if other.pk == task.pk), None)
        if at is None:
            return Neighbours(previous=None, next=None)
        return Neighbours(
            previous=board[at - 1] if at > 0 else None,
            next=board[at + 1] if at + 1 < len(board) else None,
        )
