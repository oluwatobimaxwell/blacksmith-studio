"""`SprintStatusOf` — the sprint status a Flow ticket takes when its project moves back to sprints."""

from __future__ import annotations

from apps.sprints.models import Task, TaskStatus


class SprintStatusOf:
    """Not started yet (Backlog, Plan, Specs, Maintain) is To do; Build is In progress; Review is In review; Test is
    QA; Deploy is
    Design review where the ticket has one, else In review, waiting for its merge. A blocked ticket is Blocked, its
    reason kept."""

    STAGES: dict[str, str] = {
        TaskStatus.BACKLOG: TaskStatus.TODO,
        TaskStatus.PLAN: TaskStatus.TODO,
        TaskStatus.SPECS: TaskStatus.TODO,
        TaskStatus.MAINTAIN: TaskStatus.TODO,
        TaskStatus.BUILD: TaskStatus.IN_PROGRESS,
        TaskStatus.REVIEW: TaskStatus.IN_REVIEW,
        TaskStatus.TEST: TaskStatus.QA,
    }

    def of(self, task: Task) -> str:
        from apps.sprints.services.checks.design_review_service import DesignReviewService

        if task.blocked_reason:
            return TaskStatus.BLOCKED
        if task.status == TaskStatus.DEPLOY:
            return TaskStatus.DESIGN_REVIEW if DesignReviewService.applies_on_sprints(task) else TaskStatus.IN_REVIEW
        return self.STAGES.get(task.status, task.status)
