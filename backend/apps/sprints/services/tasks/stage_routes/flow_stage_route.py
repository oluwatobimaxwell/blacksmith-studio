from __future__ import annotations

from apps.sprints.models import Task, TaskStatus, TestLeft
from apps.sprints.services.tasks.stage_routes.stage_route import StageRoute


class FlowStageRoute(StageRoute):
    """Flow: a stage is one status, and its checks are passed inside it. Review holds the code review and CI; with both
    passed on the latest commit the ticket moves to Test, where its test cases run, then to Deploy, where the owner
    accepts and merges. Changes the review asks for, a failed test case and a push after the review passed all send it
    back to be worked and reviewed again."""

    BUILDING = TaskStatus.BUILD
    REVIEWING = TaskStatus.REVIEW
    BEFORE_REVIEW = (TaskStatus.BUILD,)
    WAITS_FOR_CI = True
    #: Entering Review queues the review (`QueueReview`).
    REVIEWS_ON_ENTRY = True

    @staticmethod
    def review_passed(task: Task, pr=None) -> bool:
        """Approved on the head of the pull request the ticket is linked to now: an approval of another pull request,
        or of commits before a push, does not count. `pr` when the caller has read it already."""
        from apps.github.models import ReviewResult
        from apps.github.services.code_review import ReviewFreshness, ReviewPlan

        if not ReviewPlan.allows(task):
            return True
        pr = pr or task.linked_pull_request()
        latest = task.latest_review_round()
        if pr is None or latest is None or latest.result != ReviewResult.APPROVED or latest.pull_request_id != pr.pk:
            return False
        return not ReviewFreshness.is_stale(task, latest=latest, pr=pr)

    def approved(self, task: Task, *, just_reviewed: bool) -> bool:
        """Never on a review's word: `past_review` reads the review again, with CI, on the pull request as it is."""
        return True

    def past_review(self, task: Task) -> str | None:
        """Review passed and CI green on the latest commit: on to Test, or past it to Deploy with nothing to test."""
        if task.status != TaskStatus.REVIEW:
            return None
        stage = self.check_stage(task)
        return None if stage == TaskStatus.REVIEW else stage

    def past_qa(self, task: Task) -> str | None:
        return TaskStatus.DEPLOY if task.status == TaskStatus.TEST and self._passed(task) else None

    def sent_back(self, task: Task) -> str | None:
        """More for the teammate to do, from Review (the changes a review asked for), Test or Deploy: back to Build,
        and through Review again."""
        from apps.sprints.flow.services.flow_stages import FlowStages

        return TaskStatus.BUILD if task.status in FlowStages.CHECKS else None

    def pushed(self, task: Task) -> str | None:
        """Pushed to after the review passed, in Test or Deploy: the approval is not of this code, so back to Review."""
        return TaskStatus.REVIEW if task.status in (TaskStatus.TEST, TaskStatus.DEPLOY) else None

    def reopened(self, task: Task) -> str:
        return TaskStatus.DEPLOY

    def refusal_to_enter(self, task: Task, status: str) -> str:
        if status == TaskStatus.TEST and not self.code_passed(task):
            return 'The code review and CI have to pass on the latest commit before the ticket moves to Test.'
        if status == TaskStatus.DEPLOY and not self._passed(task):
            return 'The code review, CI and every test case have to pass before the ticket moves to Deploy.'
        return ''

    def code_passed(self, task: Task) -> bool:
        """The review approved the pull request's latest commit and its CI is green."""
        return self.test_left(task) != TestLeft.CHECKS

    def check_stage(self, task: Task) -> str:
        """The check stage a ticket past Build belongs in, on one reading: Review until its review and CI pass on the
        latest commit, Test while test cases are left, then Deploy."""
        left = self.test_left(task)
        if left == TestLeft.CHECKS:
            return TaskStatus.REVIEW
        return TaskStatus.TEST if left == TestLeft.TEST_CASES else TaskStatus.DEPLOY

    def test_left(self, task: Task) -> TestLeft:
        """What Test still needs, on one reading of the pull request the ticket is linked to now: nothing, only its test
        cases run, or its review on the head or its CI first."""
        from apps.github.services.merge_readiness import MergeReadiness

        pr = task.linked_pull_request()
        if not self.review_passed(task, pr) or MergeReadiness.ci_refusal(pr) is not None:
            return TestLeft.CHECKS
        return TestLeft.TEST_CASES if self.qa_left(task) else TestLeft.PASSED

    @staticmethod
    def tests_required(task: Task) -> bool:
        """On Flow every agent's ticket is tested by a person in Test, whatever the sprint QA switch says."""
        return bool(task.assignee_agent_slug)

    @staticmethod
    def qa_left(task: Task) -> bool:
        """Test cases still to pass, by Flow's own rule: so a project still on sprints reads its tickets as Flow
        will, in the switch's preview."""
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        return FlowStageRoute.tests_required(task) and not QaChecklistService().is_complete(task)

    def _passed(self, task: Task) -> bool:
        return self.test_left(task) == TestLeft.PASSED
