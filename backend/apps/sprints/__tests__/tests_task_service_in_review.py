"""Tests for how a review of a task's pull request starts: only when
somebody asks for one (`TaskService.trigger_pr_review`), which moves a
task not yet handed over into `IN_REVIEW` first. Moving a task to
`IN_REVIEW` by itself starts nothing.

The gate itself is exercised in
`apps/github/services/code_review/__tests__/tests_in_review_gate.py` —
here we patch it to a no-op and focus on the post-gate trigger.
"""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.sprints.models import TaskStatus
from apps.sprints.services import ActorContext, TaskService

from apps.sprints.__tests__.factories import make_project, make_sprint, make_task, make_user


class _Base(TestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.project = make_project(self.user)
        self.project.repo_full_name = 'octo/repo'
        self.project.github_installation_id = 4242
        self.project.save(update_fields=[
            'repo_full_name', 'github_installation_id',
        ])
        self.sprint = make_sprint(self.project)
        self.task = make_task(self.sprint, status=TaskStatus.IN_PROGRESS)
        self.task.github_branch = 'TXN-001-add-button'
        self.task.github_pr_number = 11
        self.task.save(update_fields=['github_branch', 'github_pr_number'])
        self.actor = ActorContext(user=self.user)

        # The gate is its own test surface — keep these tests focused
        # on the trigger by short-circuiting the gate.
        gate_patch = mock.patch(
            'apps.github.services.code_review.gates.in_review.InReviewGate.check',
        )
        self.mock_gate = gate_patch.start()
        self.addCleanup(gate_patch.stop)

        # Patch the dispatcher so we capture the request without
        # scheduling real work on a queue.
        run_patch = mock.patch(
            'apps.github.services.code_review.dispatch.ReviewDispatch.review',
        )
        self.mock_run = run_patch.start()
        self.addCleanup(run_patch.stop)


class TaskInReviewMovesOnlyTests(_Base):
    def test_should_not_start_a_review_when_moved_to_in_review(self) -> None:
        # A review starts only when somebody asks for one; moving the ticket hands nothing over.
        with self.captureOnCommitCallbacks(execute=True):
            TaskService().set_task_status(actor=self.actor, task=self.task, status=TaskStatus.IN_REVIEW)

        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.IN_REVIEW)
        self.mock_run.assert_not_called()


class TaskServiceTriggerPrReviewTests(_Base):
    def test_should_move_a_ticket_not_yet_handed_over_into_review_and_review_it(self) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            TaskService().trigger_pr_review(actor=self.actor, task=self.task)

        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.IN_REVIEW)
        self.mock_run.assert_called_once()
        (dispatched, *_), _ = self.mock_run.call_args
        self.assertEqual(dispatched.pk, self.task.pk)

    def test_should_fire_the_review_after_commit(self) -> None:
        self.task.status = TaskStatus.IN_REVIEW
        self.task.save(update_fields=['status'])

        with self.captureOnCommitCallbacks(execute=True):
            TaskService().trigger_pr_review(
                actor=self.actor, task=self.task,
            )

        self.mock_run.assert_called_once()
        (dispatched, *_), kwargs = self.mock_run.call_args
        self.assertEqual(dispatched.github_pr_number, 11)
        self.assertTrue(kwargs['on_commit'])

    def test_should_run_gate_before_dispatching(self) -> None:
        from apps.github.services.code_review import InReviewGateError

        self.mock_gate.side_effect = InReviewGateError('no branch')

        with (
            self.assertRaises(InReviewGateError),
            self.captureOnCommitCallbacks(execute=True),
        ):
            TaskService().trigger_pr_review(
                actor=self.actor, task=self.task,
            )

        self.mock_run.assert_not_called()

    def test_should_ignore_task_status_and_fire_when_task_is_done(
        self,
    ) -> None:
        # Even from DONE (or any other state), triggering the review
        # explicitly should work — the workaround the button replaces
        # is dragging back through in_progress, so we don't want the
        # trigger itself to be status-gated.
        self.task.status = TaskStatus.DONE
        self.task.save(update_fields=['status'])

        with self.captureOnCommitCallbacks(execute=True):
            TaskService().trigger_pr_review(
                actor=self.actor, task=self.task,
            )

        self.mock_run.assert_called_once()
        (dispatched, *_), kwargs = self.mock_run.call_args
        self.assertEqual(dispatched.github_pr_number, 11)
        self.assertTrue(kwargs['on_commit'])
