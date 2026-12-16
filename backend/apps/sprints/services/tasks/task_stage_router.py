"""`TaskStageRouter` — moving a ticket through the checks after its code review, as each one is passed.

The order is fixed: code review, then QA where it applies, then design review where the ticket needs one, then the
owner accepts it. Each check is a status with a lane on the board, so where a ticket sits says which check it waits on.
The router owns that order; the checks only report in. Work sent back to the teammate goes back to In progress, and
comes forward again through review.
"""

from __future__ import annotations

import logging

from apps.sprints.models import Task, TaskStatus

__all__ = ['TaskStageRouter']

logger = logging.getLogger(__name__)


class TaskStageRouter:
    #: The checks a ticket waits on after its review, which more work for the teammate takes it out of.
    CHECKS = (TaskStatus.QA, TaskStatus.DESIGN_REVIEW)
    #: Not yet handed over for review: asking for one moves the ticket into In review.
    BEFORE_REVIEW = (TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.BLOCKED)

    def next_check(self, task: Task, *, after: str) -> str | None:
        """The check the ticket goes to once `after` is behind it, or None when only accepting it is left."""
        from apps.sprints.services.checks.design_review_service import DesignReviewService
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        order = [TaskStatus.IN_REVIEW, *self.CHECKS]
        for status in order[order.index(after) + 1:]:
            if status == TaskStatus.QA and QaChecklistService.requires_qa(task) and not QaChecklistService().is_complete(task):
                return status
            if status == TaskStatus.DESIGN_REVIEW and DesignReviewService.applies(task) and not DesignReviewService.is_approved(task):
                return status
        return None

    def refusal_to_enter(self, task: Task, status: str) -> str:
        """Why the ticket may not be moved into `status` by hand yet, or '' when it may. A check is entered once the
        ones before it are passed: the code review approved, then every test case. Leaving one, backwards, is free."""
        from apps.sprints.services.checks.design_review_service import DesignReviewService
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        if status not in self.CHECKS:
            return ''
        if status == TaskStatus.QA and not QaChecklistService.requires_qa(task):
            return "QA isn't part of this ticket's work, so it can't move to QA."
        if status == TaskStatus.DESIGN_REVIEW and not DesignReviewService.applies(task):
            return "This ticket doesn't need a design review, so it can't move to Design review."
        if not self._review_passed(task):
            return 'The code review has to approve the work before it moves on. Request a review, or address its notes.'
        if status == TaskStatus.DESIGN_REVIEW and QaChecklistService.requires_qa(task) \
                and not QaChecklistService().is_complete(task):
            return 'Every test case has to pass before the design is reviewed.'
        return ''

    def reopened(self, task: Task) -> str:
        """Where an accepted ticket goes back to: the last check before accepting it, where it waited to be accepted;
        In review for one with only a code review, and In progress for one with no pull request to review."""
        from apps.sprints.services.checks.design_review_service import DesignReviewService
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        if DesignReviewService.applies(task):
            return TaskStatus.DESIGN_REVIEW
        if QaChecklistService.requires_qa(task):
            return TaskStatus.QA
        return TaskStatus.IN_REVIEW if task.github_pr_number else TaskStatus.IN_PROGRESS

    def after_review(self, task: Task, *, approved: bool) -> None:
        """An approved code review sends each ticket in review on its pull request on to its own first check: the one
        reviewed, and the others a chat's pull request carries with it."""
        if not approved:
            return
        from apps.sprints.services.tasks.pull_request_tickets import PullRequestTickets

        for reviewed in PullRequestTickets.of(task, statuses=(TaskStatus.IN_REVIEW,)):
            self.move(reviewed, self.next_check(reviewed, after=TaskStatus.IN_REVIEW))

    def after_qa(self, task: Task) -> None:
        """Every test case passed: on to design review, when the ticket needs one."""
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        if task.status == TaskStatus.QA and QaChecklistService().is_complete(task):
            self.move(task, self.next_check(task, after=TaskStatus.QA))

    def back_to_work(self, task: Task) -> None:
        """More for the teammate to do on a ticket waiting on a check: it is being worked again."""
        if task.status in self.CHECKS:
            self.move(task, TaskStatus.IN_PROGRESS)

    @staticmethod
    def _review_passed(task: Task) -> bool:
        """The code review approved the work, or the plan has no code review to wait for."""
        from apps.github.models import ReviewResult
        from apps.github.services.code_review import ReviewPlan

        if not ReviewPlan.allows(task):
            return True
        latest = task.latest_review_round()
        return latest is not None and latest.result == ReviewResult.APPROVED

    @staticmethod
    def move(task: Task, status: str | None) -> None:
        """The work moving on by itself, as the staff agent: through a check passing, or its pull request merging on
        GitHub. `force`: not somebody shuffling cards, and it holds on a sprint that has ended."""
        if status is None or status == task.status:
            return
        from apps.ai.team_duties import TeamDuties

        from apps.sprints.services.actor import ActorContext
        from apps.sprints.services.tasks.task_service import TaskService

        TaskService().set_task_status(
            actor=ActorContext(user=task.sprint.project.user, agent_slug=TeamDuties.reviewer_slug()), task=task, status=status, force=True,
        )
        logger.info('stages: ticket %s moved to %s', task.pk, status)
