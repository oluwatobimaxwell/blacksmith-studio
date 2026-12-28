"""`ReviewStageCatchUp` — tickets left in Test from before Review was a stage of its own, when Test still held the code
review and CI. One whose review or CI has not passed on its latest commit belongs in Review now: it is moved there by
Flow's own move, which queues Review's actions, so its review runs and a passing CI moves it on. One already past
them stays in Test, its test cases running as they were. Run again, it moves nothing it moved before."""

from __future__ import annotations

import logging

from apps.sprints.flow.services.flow_mode import FlowMode
from apps.sprints.models import Task, TaskStatus

__all__ = ['ReviewStageCatchUp']

logger = logging.getLogger(__name__)


class ReviewStageCatchUp:
    def run(self) -> int:
        """Moves each Flow ticket in Test that belongs in Review; returns how many it moved."""
        from apps.sprints.services.tasks.stage_routes.stage_routes import StageRoutes
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        moved = 0
        tickets = Task.objects.filter(FlowMode.projects('sprint__project__'), status=TaskStatus.TEST)
        for task in tickets.select_related('sprint__project'):
            if StageRoutes.of(task).check_stage(task) != TaskStatus.REVIEW:
                continue
            TaskStageRouter.move(task, TaskStatus.REVIEW)
            task.refresh_from_db(fields=['status'])
            if task.status == TaskStatus.REVIEW:
                moved += 1
                logger.info('flow: ticket %s moved back to Review, its review or CI not passed', task.code)
        return moved
