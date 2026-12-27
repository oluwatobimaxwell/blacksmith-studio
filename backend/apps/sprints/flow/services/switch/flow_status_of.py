"""`FlowStatusOf` — the Flow stage a sprint ticket takes when its project moves to Flow."""

from __future__ import annotations

from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.models import SprintStatus, Task, TaskStatus, TaskStatusChange


class FlowStatusOf:
    """To do becomes Specs in a running sprint with a description (its spec taken as approved), Plan in one without,
    and Backlog anywhere else. Work under way keeps its place: In progress is Build; in review is Review; QA is Test;
    design review and walkthrough are Deploy. Each goes only as far as Flow's own checks have passed: Review until the
    review and CI pass on the latest commit, Test until its test cases do. A blocked ticket takes the stage it was
    blocked from, with its block kept beside it."""

    #: Where a ticket stuck without a history of where it was blocked from waits.
    BLOCKED_DEFAULT = TaskStatus.BUILD
    BLOCKED_REASON = 'Blocked before the project moved to Flow.'

    UNDER_WAY: dict[str, str] = {
        TaskStatus.IN_PROGRESS: TaskStatus.BUILD,
        TaskStatus.IN_REVIEW: TaskStatus.REVIEW,
        TaskStatus.QA: TaskStatus.TEST,
        TaskStatus.DESIGN_REVIEW: TaskStatus.DEPLOY,
        TaskStatus.WALKTHROUGH: TaskStatus.DEPLOY,
    }

    def of(self, task: Task) -> tuple[str, bool, str]:
        """`(status, spec_approved, blocked_reason)`."""
        if task.status == TaskStatus.BLOCKED:
            return self._stage(task, self._blocked_from(task)), False, task.blocked_reason or self.BLOCKED_REASON
        if task.status == TaskStatus.TODO:
            return self._planned(task)
        return self._stage(task, task.status), False, task.blocked_reason

    def _planned(self, task: Task) -> tuple[str, bool, str]:
        if task.sprint.is_backlog or task.sprint.status != SprintStatus.ACTIVE:
            return TaskStatus.BACKLOG, False, task.blocked_reason
        if task.description.strip():
            return TaskStatus.SPECS, True, task.blocked_reason
        return TaskStatus.PLAN, False, task.blocked_reason

    def _stage(self, task: Task, status: str) -> str:
        from apps.sprints.services.tasks.stage_routes.flow_stage_route import FlowStageRoute

        if status == TaskStatus.TODO:
            return self._planned(task)[0]
        stage = self.UNDER_WAY.get(status, status)
        if stage not in FlowStages.CHECKS:
            return stage
        # As far as Flow's own checks have passed, test cases included, whatever the sprint asked for.
        return FlowStageRoute().check_stage(task)

    def _blocked_from(self, task: Task) -> str:
        """The status the ticket was in when it was last blocked, from its history."""
        change = (
            TaskStatusChange.objects.filter(task=task, to_status=TaskStatus.BLOCKED).order_by('-changed_at').first()
        )
        before = change.from_status if change else ''
        return before if before and before != TaskStatus.BLOCKED else self.BLOCKED_DEFAULT
