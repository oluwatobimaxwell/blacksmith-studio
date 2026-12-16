"""Tests for `DoneGate` — refuses `DONE` transitions unless a
reviewer approval exists (PR path) or the user supplied a completion
note (no-PR path).

The gate's contract is exercised end-to-end via `TaskService`:
happy paths land, refusals raise, Lars comments show up on the
PR-path refusals, no comment on the no-PR path (that flows to the
frontend dialog instead).
"""

from __future__ import annotations

from django.contrib.contenttypes.models import ContentType
from django.test import TestCase
from django.utils import timezone

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.comments.models import Comment
from apps.github.models import (
    PullRequest,
    ReviewResult,
    ReviewRound,
)
from apps.github.services.code_review import (
    DoneGate,
    DoneGateError,
)
from apps.github.tests._factories import (
    make_project,
    make_sprint,
    make_task,
    make_user,
)
from apps.projects.models import ProjectMode
from apps.sprints.models import (
    Sprint,
    SprintStatus,
    Task,
    TaskStatus,
)
from apps.sprints.services import ActorContext, TaskService


def _task_comments(task):
    task_ct = ContentType.objects.get_for_model(Task)
    return Comment.objects.filter(subject_type=task_ct, subject_id=task.id)


def _seed_pr_and_round(
    task: Task, *, result: str, pr_number: int = 11,
    link_pr_to_task: bool = True,
    head_branch: str | None = None,
) -> ReviewRound:
    """Create a PR row and one review round with the given result.
    `link_pr_to_task=False` mirrors the production case where the
    PR was opened on a branch that didn't match `TaskLinkage.CODE_RE`
    (e.g. `feature/reporting`) — the FK stays null and the query has
    to fall back to `task.github_pr_number` + project."""
    project = task.sprint.project
    pr = PullRequest.objects.create(
        project=project,
        task=task if link_pr_to_task else None,
        pr_number=pr_number,
        repo_full_name=project.repo_full_name,
        head_branch=head_branch if head_branch is not None else task.github_branch,
        head_sha='deadbeef' * 5,
    )
    return ReviewRound.objects.create(
        pull_request=pr,
        commit_sha='deadbeef' * 5,
        model='mock',
        findings_total=0 if result == ReviewResult.APPROVED else 3,
        posted_at=timezone.now(),
        result=result,
    )


def _active_sprint(project) -> Sprint:
    sprint = make_sprint(project)
    sprint.status = SprintStatus.ACTIVE
    sprint.save()
    return sprint


def _wired_task(pr_number: int | None = 11) -> Task:
    project = make_project(
        repo_full_name='octo/repo', github_installation_id=4242,
    )
    sprint = _active_sprint(project)
    task = make_task(sprint)
    task.status = TaskStatus.IN_REVIEW
    if pr_number is not None:
        task.github_branch = 'TXN-001-add-button'
        task.github_pr_number = pr_number
    task.save()
    return task


class DoneGateCheckTests(StandInTeam, TestCase):
    """Direct calls on the gate — verifies the raise + comment
    contract without going through the service layer."""

    def test_pr_with_approved_round_returns_silently(self) -> None:
        task = _wired_task()
        _seed_pr_and_round(task, result=ReviewResult.APPROVED)

        DoneGate().check(task)  # no raise

        self.assertEqual(
            _task_comments(task).count(), 0,
        )

    def test_pr_with_approved_round_via_task_pr_number_only(self) -> None:
        # Regression: DoneGate was rejecting tasks with reviewed PRs
        # because `Task.latest_review_round()` only queried
        # `pull_request__task` FK. That FK is populated by a branch-
        # name regex (TaskLinkage.CODE_RE) — any PR opened on a
        # non-conventional branch (e.g. `feature/reporting`) or
        # linked manually via the FE's link-github action left the
        # FK null, and the gate couldn't find the reviews.
        #
        # The task's `github_pr_number` is the authoritative link the
        # user set; the query now unions both paths.
        task = _wired_task(pr_number=39)
        # Simulate the failure case: PR row exists, has a review,
        # but the FK to the task never got set.
        _seed_pr_and_round(
            task, result=ReviewResult.APPROVED, pr_number=39,
            link_pr_to_task=False, head_branch='feature/reporting',
        )

        DoneGate().check(task)  # no raise

        self.assertEqual(
            _task_comments(task).count(), 0,
        )

    def test_pr_with_no_round_rejects_with_awaiting_review(self) -> None:
        task = _wired_task()

        with self.assertRaises(DoneGateError) as ctx:
            DoneGate().check(task)

        self.assertEqual(ctx.exception.reason, 'awaiting_review')
        comment = _task_comments(task).get()
        self.assertIn('In Review', comment.body)
        self.assertEqual(comment.author_agent_slug, 'lars')

    def test_pr_with_changes_requested_rejects(self) -> None:
        task = _wired_task()
        _seed_pr_and_round(task, result=ReviewResult.CHANGES_REQUESTED)

        with self.assertRaises(DoneGateError) as ctx:
            DoneGate().check(task)

        self.assertEqual(ctx.exception.reason, 'changes_requested')
        self.assertIn('changes', _task_comments(task).get().body)

    def test_pr_with_pending_round_rejects(self) -> None:
        task = _wired_task()
        _seed_pr_and_round(task, result=ReviewResult.PENDING)

        with self.assertRaises(DoneGateError) as ctx:
            DoneGate().check(task)

        self.assertEqual(ctx.exception.reason, 'review_in_flight')

    def test_pr_with_incomplete_review_rejects(self) -> None:
        # The gate that the original bug bypassed. An INCOMPLETE round
        # means the reviewer never read the code, so Done stays shut —
        # and the comment says it was our failure, not the apprentice's,
        # then tells them the one action that fixes it.
        task = _wired_task()
        _seed_pr_and_round(task, result=ReviewResult.INCOMPLETE)

        with self.assertRaises(DoneGateError) as ctx:
            DoneGate().check(task)

        self.assertEqual(ctx.exception.reason, 'review_incomplete')
        body = _task_comments(task).get().body.lower()
        self.assertIn('re-request review', body)
        self.assertIn('my end', body)

    def test_pr_with_cancelled_review_rejects(self) -> None:
        """A pass somebody called off judged no code, so it has no more
        standing than an incomplete one. The round exists to show the
        attempt, not to unblock anything."""
        task = _wired_task()
        _seed_pr_and_round(task, result=ReviewResult.CANCELLED)

        with self.assertRaises(DoneGateError) as ctx:
            DoneGate().check(task)

        self.assertEqual(ctx.exception.reason, 'review_cancelled')
        body = _task_comments(task).get().body.lower()
        self.assertIn('cancelled', body)

    def test_a_result_nobody_wrote_a_branch_for_still_rejects(self) -> None:
        """The gate was a deny-list: a result with no branch of its own
        fell through and opened Done. `cancelled` did exactly that the
        day it was added, so the floor is now explicit."""
        task = _wired_task()
        _seed_pr_and_round(task, result='invented_later')

        with self.assertRaises(DoneGateError) as ctx:
            DoneGate().check(task)

        self.assertEqual(ctx.exception.reason, 'not_approved')

    def test_no_pr_without_note_raises_note_required(self) -> None:
        task = _wired_task(pr_number=None)

        with self.assertRaises(DoneGateError) as ctx:
            DoneGate().check(task)

        # This path skips the Lars comment — the frontend prompts the
        # user directly for a note.
        self.assertEqual(_task_comments(task).count(), 0)
        self.assertEqual(
            ctx.exception.reason, 'completion_note_required',
        )

    def test_no_pr_with_note_returns_silently(self) -> None:
        task = _wired_task(pr_number=None)

        DoneGate().check(task, completion_note='Updated the docs.')

        self.assertEqual(
            _task_comments(task).count(), 0,
        )


class DoneGateThroughServiceTests(StandInTeam, TestCase):
    """End-to-end via `TaskService.set_task_status`. Ensures the
    view-facing surface — including note persistence — works."""

    def setUp(self) -> None:
        self.user = make_user(email='service@example.com')
        self.actor = ActorContext(user=self.user, agent_slug='')
        self.service = TaskService()

    def test_no_pr_transition_persists_note_on_task(self) -> None:
        task = _wired_task(pr_number=None)

        updated = self.service.set_task_status(
            actor=self.actor,
            task=task,
            status=TaskStatus.DONE,
            completion_note='  Fixed a typo in the readme.  ',
        )

        self.assertEqual(updated.status, TaskStatus.DONE)
        self.assertEqual(
            updated.completion_note, 'Fixed a typo in the readme.',
        )
        self.assertIsNotNone(updated.completed_at)

    def test_pr_with_approval_transitions_without_note(self) -> None:
        task = _wired_task()
        # This is about the review path through the done gate, not the
        # walkthrough that now sits in front of it by default. Said
        # explicitly rather than leaned on: a test that depends on a
        # default is a test that breaks when the default is a decision
        # somebody revisits.
        project = task.sprint.project
        project.mode = ProjectMode.PROFESSIONAL
        project.save(update_fields=['mode'])
        _seed_pr_and_round(task, result=ReviewResult.APPROVED)

        updated = self.service.set_task_status(
            actor=self.actor, task=task, status=TaskStatus.DONE,
        )

        self.assertEqual(updated.status, TaskStatus.DONE)
        # Note stays blank when the PR path is used — the review
        # round is the audit trail.
        self.assertEqual(updated.completion_note, '')

    def test_no_pr_without_note_is_refused(self) -> None:
        task = _wired_task(pr_number=None)

        with self.assertRaises(DoneGateError) as ctx:
            self.service.set_task_status(
                actor=self.actor,
                task=task,
                status=TaskStatus.DONE,
            )
        self.assertEqual(
            ctx.exception.reason, 'completion_note_required',
        )
        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.IN_REVIEW)

    def test_force_bypasses_the_gate(self) -> None:
        # `force=True` is the admin / carry-over escape hatch — no
        # approval required, no note required.
        task = _wired_task(pr_number=None)

        updated = self.service.set_task_status(
            actor=self.actor,
            task=task,
            status=TaskStatus.DONE,
            force=True,
        )
        self.assertEqual(updated.status, TaskStatus.DONE)
