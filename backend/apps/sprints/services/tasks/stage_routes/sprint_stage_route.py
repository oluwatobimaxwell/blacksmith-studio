from __future__ import annotations

from apps.sprints.models import Task, TaskStatus
from apps.sprints.services.tasks.stage_routes.stage_route import StageRoute


class SprintStageRoute(StageRoute):
    """Sprints: each check is a status with a lane of its own. Code review, then QA where it applies, then design
    review where the ticket needs one; with those passed the ticket waits where it is for its owner to accept it."""

    BUILDING = TaskStatus.IN_PROGRESS
    REVIEWING = TaskStatus.IN_REVIEW
    BEFORE_REVIEW = (TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.BLOCKED)
    #: The checks after the review, which more work for the teammate takes a ticket out of.
    CHECKS = (TaskStatus.QA, TaskStatus.DESIGN_REVIEW)

    def past_review(self, task: Task) -> str | None:
        return self._next_check(task, after=TaskStatus.IN_REVIEW)

    def past_qa(self, task: Task) -> str | None:
        if task.status != TaskStatus.QA or self.qa_left(task):
            return None
        return self._next_check(task, after=TaskStatus.QA)

    def sent_back(self, task: Task) -> str | None:
        return TaskStatus.IN_PROGRESS if task.status in self.CHECKS else None

    def reopened(self, task: Task) -> str:
        """The last check before accepting it, where it waited to be accepted; In review for one with only a code
        review, and In progress for one with no pull request to review."""
        from apps.sprints.services.checks.design_review_service import DesignReviewService
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        if DesignReviewService.applies(task):
            return TaskStatus.DESIGN_REVIEW
        if QaChecklistService.requires_qa(task):
            return TaskStatus.QA
        return TaskStatus.IN_REVIEW if task.github_pr_number else TaskStatus.IN_PROGRESS

    def refusal_to_enter(self, task: Task, status: str) -> str:
        """A check is entered once the ones before it are passed: the code review approved, then every test case.
        Leaving one, backwards, is free."""
        from apps.sprints.services.checks.design_review_service import DesignReviewService
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        if status not in self.CHECKS:
            return ''
        if status == TaskStatus.QA and not QaChecklistService.requires_qa(task):
            return "QA isn't part of this ticket's work, so it can't move to QA."
        if status == TaskStatus.DESIGN_REVIEW and not DesignReviewService.applies(task):
            return "This ticket doesn't need a design review, so it can't move to Design review."
        if not self.review_passed(task):
            return 'The code review has to approve the work before it moves on. Request a review, or address its notes.'
        if status == TaskStatus.DESIGN_REVIEW and self.qa_left(task):
            return 'Every test case has to pass before the design is reviewed.'
        return ''

    def _next_check(self, task: Task, *, after: str) -> str | None:
        """The check the ticket goes to once `after` is behind it; None with only accepting it left."""
        order = [TaskStatus.IN_REVIEW, *self.CHECKS]
        for status in order[order.index(after) + 1 :]:
            if status == TaskStatus.QA and self.qa_left(task):
                return status
            if status == TaskStatus.DESIGN_REVIEW and self.design_left(task):
                return status
        return None
