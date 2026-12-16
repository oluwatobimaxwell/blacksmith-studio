"""Tests for `InReviewGate` — the preflight that runs before any
task can move into `IN_REVIEW`.

Each failure mode posts a Lars TaskComment on the task and raises
`InReviewGateError(TaskMutationError)`. Tests lock down each branch
of the gate independently: missing branch, missing PR, project not
GitHub-wired, PR not found, PR closed, empty diff, and a happy path
where all four checks pass and the gate returns silently.
"""

from __future__ import annotations

from unittest import mock

from django.contrib.contenttypes.models import ContentType
from django.test import TestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.comments.models import Comment
from apps.github.services.code_review import (
    InReviewGate,
    InReviewGateError,
)
from apps.github.tests._factories import make_project, make_sprint, make_task
from apps.sprints.models import Task, TaskStatus
from clients.github import (
    GithubClientError,
    GithubNotFoundError,
    GithubPullRequest,
)


def _task_comments(task):
    task_ct = ContentType.objects.get_for_model(Task)
    return Comment.objects.filter(subject_type=task_ct, subject_id=task.id)


def _pr_dto(
    *,
    number: int = 11,
    state: str = 'open',
    head_ref: str = 'TXN-001-add-button',
    base_ref: str = 'main',
) -> GithubPullRequest:
    return GithubPullRequest(
        number=number, url='https://github.com/octo/repo/pull/11',
        title='add button', state=state, merged=False, draft=False,
        head_ref=head_ref, head_sha='a' * 40, base_ref=base_ref,
        merged_at=None, closed_at=None, updated_at=None,
    )


def _wire_task(*, branch: str = 'TXN-001-add-button',
               pr_number: int | None = 11) -> Task:
    """Make a Task with the parent Sprint + Project wired to GitHub."""
    project = make_project(
        repo_full_name='octo/repo', github_installation_id=4242,
    )
    sprint = make_sprint(project)
    task = make_task(sprint)
    task.github_branch = branch
    task.github_pr_number = pr_number
    task.status = TaskStatus.IN_PROGRESS
    task.save(update_fields=['github_branch', 'github_pr_number', 'status'])
    return task


class InReviewGateTests(StandInTeam, TestCase):
    def setUp(self) -> None:
        # Patch the installation client at the module seam so no test
        # ever talks to real GitHub.
        patcher = mock.patch(
            'apps.github.services.code_review.gates.in_review.'
            'GithubClient.for_installation',
        )
        self.mock_for_installation = patcher.start()
        self.addCleanup(patcher.stop)
        self.mock_client = mock.MagicMock()
        self.mock_for_installation.return_value = self.mock_client

    # ────────────────────────── happy path ────────────────────────────
    def test_returns_silently_when_all_checks_pass(self) -> None:
        task = _wire_task()
        self.mock_client.get_pull_request.return_value = _pr_dto()
        self.mock_client.count_pull_request_files.return_value = 3

        InReviewGate().check(task)  # no raise

        # Lars posts no TaskComment on the happy path — silence is
        # the contract.
        self.assertEqual(
            _task_comments(task).count(), 0,
        )

    # ─────────────── data preconditions (no GitHub call) ──────────────
    def test_rejects_when_task_has_no_branch(self) -> None:
        task = _wire_task(branch='', pr_number=None)

        with self.assertRaises(InReviewGateError):
            InReviewGate().check(task)

        comment = _task_comments(task).get()
        self.assertEqual(comment.author_agent_slug, 'lars')
        self.assertIn('branch', comment.body.lower())
        # No GitHub call when the branch check fails — the client
        # construction never happens.
        self.mock_for_installation.assert_not_called()

    def test_rejects_when_task_has_no_pr_number(self) -> None:
        task = _wire_task(pr_number=None)

        with self.assertRaises(InReviewGateError):
            InReviewGate().check(task)

        comment = _task_comments(task).get()
        self.assertIn('PR', comment.body)
        self.assertIn(task.github_branch, comment.body)
        self.mock_for_installation.assert_not_called()

    # ───────────────────── project misconfiguration ───────────────────
    def test_rejects_when_project_not_wired_to_github(self) -> None:
        project = make_project(repo_full_name='', github_installation_id=None)
        sprint = make_sprint(project)
        task = make_task(sprint)
        task.github_branch = 'feat/x'
        task.github_pr_number = 7
        task.save()

        with self.assertRaises(InReviewGateError) as ctx:
            InReviewGate().check(task)

        # Project setup is an ops issue, not the apprentice's — no
        # Lars TaskComment is posted; the message comes back through
        # the transition error instead.
        self.assertEqual(_task_comments(task).count(), 0)
        self.assertIn('GitHub', str(ctx.exception))

    # ──────────────────────── GitHub-side failures ────────────────────
    def test_rejects_when_pr_not_found_on_github(self) -> None:
        task = _wire_task()
        self.mock_client.get_pull_request.side_effect = GithubNotFoundError(
            'Not Found.', 404,
        )

        with self.assertRaises(InReviewGateError):
            InReviewGate().check(task)

        comment = _task_comments(task).get()
        self.assertIn('#11', comment.body)
        # 4xx-not-found is "apprentice did something wrong" so we
        # post the friendly comment; transient lookups would be
        # surfaced differently.

    def test_rejects_when_pr_is_closed(self) -> None:
        task = _wire_task()
        self.mock_client.get_pull_request.return_value = _pr_dto(state='closed')

        with self.assertRaises(InReviewGateError):
            InReviewGate().check(task)

        comment = _task_comments(task).get()
        self.assertIn('closed', comment.body)
        # No file count call when the state check has already failed.
        self.mock_client.count_pull_request_files.assert_not_called()

    def test_rejects_when_diff_is_empty(self) -> None:
        task = _wire_task()
        self.mock_client.get_pull_request.return_value = _pr_dto()
        self.mock_client.count_pull_request_files.return_value = 0

        with self.assertRaises(InReviewGateError):
            InReviewGate().check(task)

        comment = _task_comments(task).get()
        self.assertIn('no changes', comment.body.lower())
        self.assertIn('main', comment.body)  # base ref

    def test_propagates_transient_github_failures_without_comment(self) -> None:
        # A 5xx / network blip is infra, not user error — don't burn
        # the apprentice with a Lars comment about something they
        # can't fix. Surface as a transition error and let the
        # frontend retry path handle it.
        task = _wire_task()
        self.mock_client.get_pull_request.side_effect = GithubClientError(
            'GitHub 503.', 503,
        )

        with self.assertRaises(InReviewGateError):
            InReviewGate().check(task)

        self.assertEqual(_task_comments(task).count(), 0)
