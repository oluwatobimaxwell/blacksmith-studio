from __future__ import annotations

from apps.sprints.models import Task
from apps.sprints.services.tasks.board_scopes.board_scope import BoardScope
from apps.sprints.services.tasks.board_scopes.flow_board_scope import FlowBoardScope
from apps.sprints.services.tasks.board_scopes.sprint_board_scope import SprintBoardScope


class BoardScopes:
    """The board for a ticket's project: Flow's on a Flow project, the sprints' otherwise."""

    FLOW = FlowBoardScope()
    SPRINT = SprintBoardScope()

    @classmethod
    def of(cls, task: Task) -> BoardScope:
        from apps.sprints.flow.services import FlowMode

        return cls.FLOW if FlowMode.applies(task.sprint.project) else cls.SPRINT
