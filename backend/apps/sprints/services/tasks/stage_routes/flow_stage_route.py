from __future__ import annotations

from apps.sprints.models import Task, TaskStatus
from apps.sprints.services.tasks.stage_routes.stage_route import StageRoute


class FlowStageRoute(StageRoute):
    """Flow: a stage is one status, and its checks are passed inside it. Test holds the code review, CI and QA; with
    all three passed the ticket moves to Deploy, where the design review is done and the owner accepts and merges."""

    BUILDING = TaskStatus.BUILD
    REVIEWING = TaskStatus.TEST
    BEFORE_REVIEW = (TaskStatus.BUILD,)
    WAITS_FOR_CI = True

    @staticmethod
    def review_passed(task: Task) -> bool:
        """Approved on the pull request's head: a push since the approval waits for the review of the new commits."""
        from apps.github.services.code_review import ReviewFreshness

        return StageRoute.review_passed(task) and not ReviewFreshness.is_stale(task)

    def approved(self, task: Task, *, just_reviewed: bool) -> bool:
        """Always read again: a push may have come in while the review ran."""
        return self.review_passed(task)

    def past_review(self, task: Task) -> str | None:
        return TaskStatus.DEPLOY if self._tested(task) else None

    def past_qa(self, task: Task) -> str | None:
        if task.status != TaskStatus.TEST or not self.review_passed(task):
            return None
        return self.past_review(task)

    def sent_back(self, task: Task) -> str | None:
        """From Deploy, or from Test once the review passed (a test case failed): back to Build. Changes the review
        asked for are made in Test, as the review reads each push again."""
        if task.status == TaskStatus.DEPLOY or (task.status == TaskStatus.TEST and self.review_passed(task)):
            return TaskStatus.BUILD
        return None

    def reopened(self, task: Task) -> str:
        return TaskStatus.DEPLOY

    def refusal_to_enter(self, task: Task, status: str) -> str:
        if status == TaskStatus.DEPLOY and not (self.review_passed(task) and self._tested(task)):
            return 'The code review, CI and every test case have to pass before the ticket moves to Deploy.'
        return ''

    def _tested(self, task: Task) -> bool:
        """What Test checks besides the review has passed: CI and every test case."""
        from apps.github.services.merge_readiness import MergeReadiness

        return not self.qa_left(task) and MergeReadiness.ci_refusal(task.linked_pull_request()) is None
