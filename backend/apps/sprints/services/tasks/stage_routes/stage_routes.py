from __future__ import annotations

from apps.sprints.models import Task
from apps.sprints.services.tasks.stage_routes.flow_stage_route import FlowStageRoute
from apps.sprints.services.tasks.stage_routes.sprint_stage_route import SprintStageRoute
from apps.sprints.services.tasks.stage_routes.stage_route import StageRoute


class StageRoutes:
    """The route for a ticket's project: Flow's on a Flow project, the sprints' otherwise."""

    FLOW = FlowStageRoute()
    SPRINT = SprintStageRoute()

    @classmethod
    def of(cls, task: Task) -> StageRoute:
        from apps.sprints.services.flow.flow_mode import FlowMode

        return cls.FLOW if FlowMode.applies(task.sprint.project) else cls.SPRINT
