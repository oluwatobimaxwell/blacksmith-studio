"""What stands between a ticket's pull request and merging, which closes the ticket: its CI checks, an approval of the
commit it is on now, every rule closing has, and GitHub able to merge it. One rule (`MergeReadiness`) for the merge
button, the API and the teammate's tool; closing by hand waits on the CI checks too."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.github.models import PullRequest, ReviewResult
from apps.github.models.pull_request import PullRequestStatus
from apps.github.services.code_review import DoneGate, DoneGateError, ReviewFreshness
from apps.github.services.merge_readiness import MergeReadiness
from apps.github.services.pull_request_merge import MergeRefused, PullRequestMerge
from apps.github.tests._factories import make_user
from apps.projects.models import ProjectMode
from apps.sprints.models import TaskStatus
from apps.sprints.services import ActorContext, TaskMutationError, TaskService

from apps.github.services.code_review.__tests__.tests_done_gate import _seed_pr_and_round, _wired_task

NEWER = 'cafef00d' * 5
PR_SERVICE = 'apps.github.services.task_pr_service.TaskPrService.merge_pr'
REFRESH = 'apps.github.services.pull_request_checks.PullRequestChecks.refresh'


def _checks(*results: str) -> list[dict]:
    return [{'name': f'check {index}', 'result': result} for index, result in enumerate(results)]


def _pr(task, **fields) -> PullRequest:
    pr = PullRequest.objects.get(task=task)
    PullRequest.objects.filter(pk=pr.pk).update(**fields)
    pr.refresh_from_db()
    return pr


class MergeReadinessTests(TestCase):
    def setUp(self) -> None:
        self.task = _wired_task()
        _seed_pr_and_round(self.task, result=ReviewResult.APPROVED)

    def test_should_hold_the_work_back_while_a_check_failed_or_is_still_running(self) -> None:
        failed = _pr(self.task, checks=_checks('failed', 'failed', 'passed'))
        self.assertEqual(MergeReadiness.ci_refusal(failed), "2 CI checks didn't pass. Fix them first: every check has to pass.")

        running = _pr(self.task, checks=_checks('running', 'passed'))
        self.assertIn('still checking', MergeReadiness.ci_refusal(running))

    def test_should_let_it_on_when_every_check_passed_or_there_is_none_to_read(self) -> None:
        self.assertIsNone(MergeReadiness.ci_refusal(_pr(self.task, checks=_checks('passed', 'skipped'))))
        self.assertIsNone(MergeReadiness.ci_refusal(_pr(self.task, checks=None)))

    def test_should_merge_only_an_open_pull_request_with_passing_checks_that_github_can_merge(self) -> None:
        pr = _pr(self.task, status=PullRequestStatus.OPEN, mergeable_state='clean', checks=_checks('passed'))
        self.assertIsNone(MergeReadiness.merge_refusal(pr, self.task))

        unstable = _pr(self.task, mergeable_state='unstable', checks=_checks('failed'))
        self.assertIn("didn't pass", MergeReadiness.merge_refusal(unstable, self.task))

        behind = _pr(self.task, mergeable_state='behind', checks=_checks('passed'))
        self.assertIn('behind the base branch', MergeReadiness.merge_refusal(behind, self.task))


class StaleApprovalTests(TestCase):
    def setUp(self) -> None:
        self.task = _wired_task()
        _seed_pr_and_round(self.task, result=ReviewResult.APPROVED)

    def test_should_not_close_on_an_approval_of_an_older_commit(self) -> None:
        _pr(self.task, head_sha=NEWER)

        with self.assertRaises(DoneGateError) as raised:
            DoneGate().check(self.task)

        self.assertEqual(raised.exception.reason, 'review_stale')

    def test_should_review_the_new_commits_when_an_approved_pull_request_is_pushed_to(self) -> None:
        with mock.patch('apps.github.services.code_review.review_freshness.ReviewDispatch.review') as review:
            self.assertFalse(ReviewFreshness.review_again_if_stale(self.task, _pr(self.task)))
            self.assertTrue(ReviewFreshness.review_again_if_stale(self.task, _pr(self.task, head_sha=NEWER)))

        review.assert_called_once_with(self.task, on_commit=True)

    def test_should_not_review_again_a_ticket_already_closed(self) -> None:
        self.task.status = TaskStatus.DONE
        self.task.save(update_fields=['status'])

        with mock.patch('apps.github.services.code_review.review_freshness.ReviewDispatch.review') as review:
            self.assertFalse(ReviewFreshness.review_again_if_stale(self.task, _pr(self.task, head_sha=NEWER)))

        review.assert_not_called()


def _approved_professional_task():
    """A ticket in review whose code review approved it, on a project with no walkthrough in front of closing."""
    task = _wired_task()
    project = task.sprint.project
    project.mode = ProjectMode.PROFESSIONAL
    project.save(update_fields=['mode'])
    _seed_pr_and_round(task, result=ReviewResult.APPROVED)
    return task


class ClosingTests(TestCase):
    def setUp(self) -> None:
        self.task = _approved_professional_task()
        self.actor = ActorContext(user=make_user(email='accepter@example.com'), agent_slug='')

    def test_should_not_close_the_ticket_while_its_checks_fail(self) -> None:
        _pr(self.task, checks=_checks('failed'))

        with self.assertRaisesMessage(TaskMutationError, "1 CI check didn't pass"):
            TaskService().set_task_status(actor=self.actor, task=self.task, status=TaskStatus.DONE)

    def test_should_close_the_ticket_once_every_check_passed(self) -> None:
        _pr(self.task, checks=_checks('passed'))

        updated = TaskService().set_task_status(actor=self.actor, task=self.task, status=TaskStatus.DONE)

        self.assertEqual(updated.status, TaskStatus.DONE)


@mock.patch(REFRESH)
class PullRequestMergeTests(TestCase):
    """Merging a ticket's pull request closes the ticket, by every rule closing has."""

    def setUp(self) -> None:
        self.task = _approved_professional_task()
        self.user = make_user(email='merger@example.com')

    def _ready(self, **fields) -> PullRequest:
        return _pr(self.task, **{'status': PullRequestStatus.OPEN, 'mergeable_state': 'clean', 'checks': _checks('passed'), **fields})

    def test_should_close_the_ticket_as_it_merges_it_squashed_as_the_person(self, _refresh) -> None:
        self._ready()

        with mock.patch(PR_SERVICE) as merge:
            merged = PullRequestMerge().merge(actor=self.user, subject=self.task)

        self.assertEqual(merge.call_args.kwargs['actor'].user, self.user)
        self.assertEqual(merge.call_args.kwargs['merge_method'], 'squash')
        self.assertEqual(merged.status, PullRequestStatus.MERGED)
        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.DONE)

    def test_should_leave_the_ticket_open_when_github_will_not_merge(self, _refresh) -> None:
        from clients.github import GithubValidationError

        self._ready()

        with mock.patch(PR_SERVICE, side_effect=GithubValidationError('Pull Request is not mergeable', 405)), \
                self.assertRaisesMessage(MergeRefused, 'GitHub would not merge it'):
            PullRequestMerge().merge(actor=self.user, subject=self.task)

        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.IN_REVIEW)

    def test_should_not_merge_what_may_not_close(self, _refresh) -> None:
        from apps.github.models import ReviewRound

        self._ready()
        ReviewRound.objects.filter(pull_request__task=self.task).update(result=ReviewResult.CHANGES_REQUESTED)

        with mock.patch(PR_SERVICE) as merge, self.assertRaisesMessage(MergeRefused, 'asked for changes'):
            PullRequestMerge().merge(actor=self.user, subject=self.task)

        merge.assert_not_called()
        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.IN_REVIEW)

    def test_should_refuse_to_merge_with_failing_checks_though_github_would(self, _refresh) -> None:
        self._ready(mergeable_state='unstable', checks=_checks('failed'))

        with mock.patch(PR_SERVICE) as merge, self.assertRaisesMessage(MergeRefused, "didn't pass"):
            PullRequestMerge().merge(actor=self.user, subject=self.task)

        merge.assert_not_called()

    def test_should_refuse_to_merge_what_changed_after_its_approval(self, _refresh) -> None:
        self._ready(head_sha=NEWER)

        with mock.patch(PR_SERVICE) as merge, self.assertRaisesMessage(MergeRefused, 'changed since it was approved'):
            PullRequestMerge().merge(actor=self.user, subject=self.task)

        merge.assert_not_called()


class MergedOnGithubTests(TestCase):
    def test_should_close_the_ticket_of_a_pull_request_merged_on_github(self) -> None:
        from apps.github.services.merged_ticket import MergedTicket

        task = _wired_task()
        _seed_pr_and_round(task, result=ReviewResult.APPROVED)

        MergedTicket.follow_github(_pr(task, status=PullRequestStatus.MERGED))

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.DONE)
