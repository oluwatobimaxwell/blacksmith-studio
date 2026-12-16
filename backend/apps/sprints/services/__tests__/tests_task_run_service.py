"""What a teammate's run at a ticket does, and how each ending lands.

The sandbox is faked throughout. What is under test is the part that
has to agree with itself — the run row, the thread, and the ticket —
not git, and certainly not an agent.
"""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase

from services.developer.implement import ImplementPass

from apps.sprints.models import TaskRun, TaskRunState
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.__tests__._factories import actor_for, seed_teammate_task


def _seed(**kwargs):
    return seed_teammate_task(**kwargs)


class StartTests(TestCase):
    def test_should_queue_a_run_and_hand_back_the_row(self) -> None:
        user, _, task = _seed()

        # The queueing is deferred to commit, so the worker cannot
        # read a row its own transaction has not written yet — which
        # means the test has to reach commit to see it happen.
        with patch.object(TaskRunService, 'dispatch') as dispatch:
            with self.captureOnCommitCallbacks(execute=True):
                run = TaskRunService().start(actor=actor_for(user), task=task)

        self.assertEqual(run.state, TaskRunState.QUEUED)
        self.assertEqual(run.agent_slug, 'tunde')
        dispatch.assert_called_once()

    def test_should_refuse_while_teammates_are_switched_off(self) -> None:
        user, _, task = _seed(teammates=False)

        with self.assertRaises(TaskMutationError):
            TaskRunService().start(actor=actor_for(user), task=task)

    def test_should_refuse_a_ticket_with_no_teammate_on_it(self) -> None:
        user, _, task = _seed()
        task.assignee_agent_slug = ''
        task.save(update_fields=['assignee_agent_slug'])

        with self.assertRaises(TaskMutationError):
            TaskRunService().start(actor=actor_for(user), task=task)

    def test_should_refuse_when_there_is_no_repository(self) -> None:
        # The work has nowhere to go, and finding that out in a worker
        # two minutes later is finding it out in a log.
        user, _, task = _seed(repo='')

        with self.assertRaises(TaskMutationError):
            TaskRunService().start(actor=actor_for(user), task=task)

    def test_should_refuse_a_second_run_while_one_is_going(self) -> None:
        user, _, task = _seed()
        TaskRun.objects.create(
            task=task, agent_slug='tunde', state=TaskRunState.RUNNING,
        )

        with self.assertRaises(TaskMutationError):
            TaskRunService().start(actor=actor_for(user), task=task)

    def test_should_allow_another_run_once_the_last_one_ended(self) -> None:
        user, _, task = _seed()
        TaskRun.objects.create(
            task=task, agent_slug='tunde', state=TaskRunState.FAILED,
        )

        with patch.object(TaskRunService, 'dispatch'):
            run = TaskRunService().start(actor=actor_for(user), task=task)

        self.assertEqual(run.state, TaskRunState.QUEUED)


class PipelineGuardTests(TestCase):
    """What stops a run from being paid for twice, or for nothing."""

    def test_should_refuse_a_ticket_nobody_owns(self) -> None:
        """Its pull request would be opened in nobody's name."""
        user, _, task = _seed()
        task.assignee_user = None
        task.save(update_fields=['assignee_user'])

        with self.assertRaises(TaskMutationError):
            TaskRunService().start(actor=actor_for(user), task=task)

    def test_should_fail_a_step_that_raised_rather_than_leave_it_running(self) -> None:
        """Left running, the dead-run sweep would run it again."""
        _, _, task = _seed()
        run = TaskRun.objects.create(task=task, agent_slug='tunde', kind=TaskRunKind.TURN)

        with patch('apps.sprints.services.task_work.steps.TurnStep.execute', side_effect=RuntimeError('boom')):
            TaskRunService().execute(run)

        run.refresh_from_db()
        self.assertEqual(run.state, TaskRunState.FAILED)
        self.assertNotIn('boom', run.message)

    def test_should_not_let_a_worker_write_over_a_stop(self) -> None:
        _, _, task = _seed()
        run = TaskRun.objects.create(task=task, agent_slug='tunde', state=TaskRunState.CANCELLED)

        TaskRunService().mark(run, TaskRunState.SUCCEEDED)

        run.refresh_from_db()
        self.assertEqual(run.state, TaskRunState.CANCELLED)



class _FakeThread:
    """Stands in for the in-place message. Records what it was told,
    because what the person watching ends up reading is the thing
    worth asserting on."""

    def __init__(self, events, *_args, **_kwargs):
        self._events = events
        self.closed_with = None

    def __call__(self, *_args, **_kwargs):
        return self

    def opened(self):
        from contextlib import contextmanager

        @contextmanager
        def _noop():
            yield self

        return _noop()

    def follow(self, events):
        list(events)
        return self._events

    def close(self, text):
        self.closed_with = text
        return bool(text)


class ExecuteTests(TestCase):
    """A turn: write, push, and stop there."""

    def _run_with(self, done):
        _, _, task = _seed()
        run = TaskRun.objects.create(task=task, agent_slug='tunde')
        thread = _FakeThread(done)
        with patch(
            'apps.ai.services.implementation_thread.ImplementationThread',
            thread,
        ), patch(
            'services.developer.ProjectSandboxDev.watch_implementation',
            return_value=iter(()),
        ):
            TaskRunService().execute(run)

        run.refresh_from_db()
        task.refresh_from_db()
        return run, task, thread

    def _wrote(self):
        return {
            'kind': 'done', 'ok': True, 'text': 'Added the endpoint.',
            'outcome': ImplementPass.wrote(
                branch='feat/atl-7', commit_sha='abc123',
                pr_number=None, pr_url='',
            ),
        }

    def test_should_record_a_run_that_wrote_and_pushed(self) -> None:
        run, task, thread = self._run_with(self._wrote())

        self.assertEqual(run.state, TaskRunState.SUCCEEDED)
        self.assertEqual((run.branch, run.commit_sha), ('feat/atl-7', 'abc123'))
        self.assertEqual(task.github_branch, 'feat/atl-7')
        self.assertEqual(thread.closed_with, 'Added the endpoint.')

    def test_should_queue_nothing_after_a_turn(self) -> None:
        """The pull request is opened when the developer asks for it."""
        _, task, _ = self._run_with(self._wrote())

        self.assertEqual(TaskRun.objects.filter(task=task).count(), 1)

    def test_should_not_read_a_run_that_changed_nothing_as_a_failure(
        self,
    ) -> None:
        # A teammate that read the code and found the ticket already
        # satisfied has done its job.
        run, _, thread = self._run_with({
            'kind': 'done', 'ok': False,
            'outcome': ImplementPass.refused(
                ImplementPass.NO_CHANGE, 'Nothing needed changing.',
            ),
        })

        self.assertEqual(run.state, TaskRunState.NO_CHANGE)
        self.assertEqual(thread.closed_with, 'Nothing needed changing.')

    def test_should_fail_a_run_that_stopped_before_it_finished(self) -> None:
        # No `done` event at all means the worker itself went, which
        # the generator cannot report on its own behalf.
        run, task, _ = self._run_with(None)

        self.assertEqual(run.state, TaskRunState.FAILED)
        self.assertTrue(run.ended_at)
        self.assertEqual(TaskRun.objects.filter(task=task).count(), 1)
