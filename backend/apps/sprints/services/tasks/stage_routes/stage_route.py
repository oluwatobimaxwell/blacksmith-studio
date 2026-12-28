from __future__ import annotations

from apps.sprints.models import Task


class StageRoute:
    """A delivery mode's way through the checks after the code is written: where code is written and reviewed, where
    each passed check sends the ticket, and where work sent back goes. `TaskStageRouter` asks it and does the moving."""

    #: Where the code is written.
    BUILDING: str
    #: Where the pull request is reviewed.
    REVIEWING: str
    #: Not yet handed over for review: asking for one moves the ticket into `REVIEWING`.
    BEFORE_REVIEW: tuple[str, ...]
    #: Whether a ticket in review waits for CI before it moves on.
    WAITS_FOR_CI: bool = False
    #: Whether moving a ticket into review queues its review by itself, so a caller that moved it does not.
    REVIEWS_ON_ENTRY: bool = False

    def past_review(self, task: Task) -> str | None:
        """Where an approved ticket in review goes, or None to stay."""
        raise NotImplementedError

    def past_qa(self, task: Task) -> str | None:
        """Where a ticket goes once every test case passed, or None to stay."""
        raise NotImplementedError

    def sent_back(self, task: Task) -> str | None:
        """Where more work for the teammate takes the ticket, or None to stay."""
        raise NotImplementedError

    def reopened(self, task: Task) -> str:
        """Where an accepted ticket goes back to."""
        raise NotImplementedError

    def pushed(self, task: Task) -> str | None:
        """Where a ticket goes when its pull request is pushed to after the review approved it, or None to have the
        new commits reviewed where it is."""
        return None

    def approved(self, task: Task, *, just_reviewed: bool) -> bool:
        """Whether the ticket's review passed: on the word of a review that has just approved it, or asked."""
        return just_reviewed or self.review_passed(task)

    def after_review(self, task: Task, *, just_reviewed: bool) -> str | None:
        """Where a ticket in review goes once its pull request is approved, or None to stay."""
        return self.past_review(task) if self.approved(task, just_reviewed=just_reviewed) else None

    def refusal_to_enter(self, task: Task, status: str) -> str:
        """Why the ticket may not be moved into `status` by hand yet, or '' when it may."""
        raise NotImplementedError

    @staticmethod
    def review_passed(task: Task) -> bool:
        """The code review approved the work, or the plan has no code review to wait for."""
        from apps.github.models import ReviewResult
        from apps.github.services.code_review import ReviewPlan

        if not ReviewPlan.allows(task):
            return True
        latest = task.latest_review_round()
        return latest is not None and latest.result == ReviewResult.APPROVED

    @staticmethod
    def qa_left(task: Task) -> bool:
        """The ticket has test cases still to pass."""
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        return QaChecklistService.requires_qa(task) and not QaChecklistService().is_complete(task)

    @staticmethod
    def design_left(task: Task) -> bool:
        """The ticket needs a design review that has not approved it yet."""
        from apps.sprints.services.checks.design_review_service import DesignReviewService

        return DesignReviewService.applies(task) and not DesignReviewService.is_approved(task)
