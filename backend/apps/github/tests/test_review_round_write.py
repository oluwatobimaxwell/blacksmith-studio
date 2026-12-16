"""A pass that never read the code does not overwrite one that did.

Both land on the same commit and the row is keyed on it, so without a
guard a review failing seconds after a good one replaces
`changes_requested` with `incomplete` — and the done gate, which reads
exactly this field, starts refusing a ticket somebody was already told
about.
"""

from __future__ import annotations

from django.test import TestCase
from django.utils import timezone

from apps.github.models import ReviewResult, ReviewRound
from apps.github.services.pull_request_service import PullRequestService

from apps.github.tests._factories import make_project

SHA = 'a' * 40


class ReviewRoundWriteTests(TestCase):
    def setUp(self) -> None:
        self.project = make_project(repo_full_name='octo/repo')
        self.pr = PullRequestService.get_or_create(
            project=self.project, pr_number=11, head_branch='feat',
        )

    def _apply(self, result: str, **over) -> ReviewRound:
        return PullRequestService.apply_review_round(
            self.pr,
            commit_sha=over.pop('commit_sha', SHA),
            model='deepseek-v4-pro',
            findings_total=over.pop('findings_total', 0),
            findings_by_severity={},
            mention_triggered=False,
            posted_at=timezone.now(),
            result=result,
            **over,
        )

    def test_should_keep_a_verdict_when_a_later_pass_fails(self) -> None:
        self._apply(ReviewResult.CHANGES_REQUESTED, findings_total=3)

        self._apply(ReviewResult.INCOMPLETE)

        round_ = ReviewRound.objects.get(pull_request=self.pr)
        self.assertEqual(round_.result, ReviewResult.CHANGES_REQUESTED)
        self.assertEqual(round_.findings_total, 3)

    def test_should_keep_an_approval_when_a_later_pass_fails(self) -> None:
        self._apply(ReviewResult.APPROVED)

        self._apply(ReviewResult.PENDING)

        self.assertEqual(
            ReviewRound.objects.get(pull_request=self.pr).result,
            ReviewResult.APPROVED,
        )

    def test_should_record_a_failure_when_nothing_landed_before(
        self,
    ) -> None:
        """The done gate has to know the last thing to happen on this
        commit was a review that did not finish."""
        self._apply(ReviewResult.INCOMPLETE)

        self.assertEqual(
            ReviewRound.objects.get(pull_request=self.pr).result,
            ReviewResult.INCOMPLETE,
        )

    def test_should_let_a_verdict_replace_an_earlier_failure(self) -> None:
        self._apply(ReviewResult.INCOMPLETE)

        self._apply(ReviewResult.CHANGES_REQUESTED, findings_total=2)

        self.assertEqual(
            ReviewRound.objects.get(pull_request=self.pr).result,
            ReviewResult.CHANGES_REQUESTED,
        )

    def test_should_let_a_verdict_replace_another_verdict(self) -> None:
        """A re-review of the same commit is still allowed to change
        its mind."""
        self._apply(ReviewResult.CHANGES_REQUESTED, findings_total=1)

        self._apply(ReviewResult.APPROVED)

        self.assertEqual(
            ReviewRound.objects.get(pull_request=self.pr).result,
            ReviewResult.APPROVED,
        )

    def test_should_not_touch_a_different_commit(self) -> None:
        self._apply(ReviewResult.APPROVED)

        self._apply(ReviewResult.INCOMPLETE, commit_sha='b' * 40)

        self.assertEqual(ReviewRound.objects.count(), 2)
