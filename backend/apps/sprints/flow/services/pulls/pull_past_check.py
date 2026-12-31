"""`PullPastCheck` — a ticket that passed a check after Build, moved on once the stage after it has room. Its check
moved it as it passed (`TaskStageRouter`), unless that stage was full: then it waited, shown on the board as waiting
for room, and this moves it. Every Flow project has it: the move is the check's, not a setting's, and spends nothing."""

from __future__ import annotations

from apps.sprints.flow.services.pulls.base_pull import BasePull
from apps.sprints.models import FlowSettings, Task


class PullPastCheck(BasePull):
    def applies(self, settings: FlowSettings) -> bool:
        return True

    def ready(self, task: Task) -> bool:
        return self.passed_to(task) == self.target

    def passed_to(self, task: Task) -> str | None:
        """Where the ticket's check sends it now, read on its pull request, review, CI and test cases as they are."""
        raise NotImplementedError

    @staticmethod
    def route():
        # Lazy: the stage routes load the task services, which load Flow's.
        from apps.sprints.services.tasks.stage_routes.stage_routes import StageRoutes

        return StageRoutes.FLOW

    def take(self, task: Task) -> None:
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        TaskStageRouter.carry(task, self.target)
