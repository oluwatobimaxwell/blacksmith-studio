from unittest.mock import patch

from django.test import TestCase

from apps.sandboxes.enums import OperationKind, SandboxState
from apps.sandboxes.models import Sandbox, SandboxOperation
from apps.sandboxes.services import SandboxService
from apps.sandboxes.__tests__._factories import FakeBox

from apps.sprints.models import Task, TaskRun, TaskRunState
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.task_work.run_waker import RunWaker

ENQUEUE = 'apps.sprints.services.task_work.run_waker.RunWaker._enqueue'


class RunWakerTests(TestCase):
    def setUp(self) -> None:
        _, _, self.task = seed_teammate_task()

    def _run(self, kind=TaskRunKind.TURN, state=TaskRunState.QUEUED) -> TaskRun:
        return TaskRun.objects.create(task=self.task, kind=kind, state=state, agent_slug='tunde')

    def test_should_wake_the_run_that_has_waited_longest(self) -> None:
        other = Task.objects.create(sprint=self.task.sprint, title='Another ticket', code='ATL-8', assignee_agent_slug='tunde')
        first = self._run()
        TaskRun.objects.create(task=other, kind=TaskRunKind.TURN, agent_slug='tunde')

        with patch(ENQUEUE) as enqueue, self.captureOnCommitCallbacks(execute=True):
            woken = RunWaker().wake_next()

        first.refresh_from_db()
        self.assertEqual(woken.pk, first.pk)
        self.assertTrue(first.attempt)
        enqueue.assert_called_once_with(str(first.pk), first.attempt)

    def test_should_wake_nothing_when_nobody_is_waiting(self) -> None:
        self._run(state=TaskRunState.RUNNING)

        self.assertIsNone(RunWaker().wake_next())

    def test_should_wake_a_run_when_a_sandbox_is_discarded(self) -> None:
        run = self._run()
        record = Sandbox.objects.create(project=self.task.sprint.project, task=self.task, state=SandboxState.READY)

        with patch(ENQUEUE) as enqueue, self.captureOnCommitCallbacks(execute=True):
            SandboxService().discard(record, box=FakeBox())

        run.refresh_from_db()
        enqueue.assert_called_once_with(str(run.pk), run.attempt)

    def test_should_wake_a_run_when_a_kept_sandbox_is_left_idle(self) -> None:
        run = self._run()
        lease = self._lease()

        with patch(ENQUEUE) as enqueue, self.captureOnCommitCallbacks(execute=True):
            SandboxService().release(lease)

        run.refresh_from_db()
        enqueue.assert_called_once_with(str(run.pk), run.attempt)

    def test_should_wake_nothing_while_the_sandbox_is_still_in_use(self) -> None:
        self._run()
        lease = self._lease()
        SandboxOperation.objects.create(sandbox=lease.sandbox, kind=OperationKind.IMPLEMENT, ref_id='r2')

        with patch(ENQUEUE) as enqueue, self.captureOnCommitCallbacks(execute=True):
            SandboxService().release(lease)

        enqueue.assert_not_called()

    def _lease(self) -> SandboxOperation:
        record = Sandbox.objects.create(project=self.task.sprint.project, task=self.task, state=SandboxState.READY)
        return SandboxOperation.objects.create(sandbox=record, kind=OperationKind.IMPLEMENT, ref_id='r1')


class TryAgainTests(TestCase):
    """Asking again now for a machine for the ticket's waiting turn."""

    def setUp(self) -> None:
        from apps.sprints.services.actor import ActorContext

        user, _, self.task = seed_teammate_task()
        self.actor = ActorContext(user=user)

    def test_should_wake_the_tickets_waiting_turn_now(self) -> None:
        from apps.sprints.services.runs.task_run_service import TaskRunService

        run = TaskRun.objects.create(task=self.task, kind=TaskRunKind.TURN, state=TaskRunState.QUEUED, agent_slug='tunde')

        with patch(ENQUEUE) as enqueue, self.captureOnCommitCallbacks(execute=True):
            woken = TaskRunService().try_again(task=self.task)

        self.assertEqual(woken.pk, run.pk)
        self.assertEqual(enqueue.call_args.args[0], str(run.pk))

    def test_should_refuse_when_nothing_is_waiting(self) -> None:
        from apps.sprints.services.exceptions import TaskMutationError
        from apps.sprints.services.runs.task_run_service import TaskRunService

        TaskRun.objects.create(task=self.task, kind=TaskRunKind.TURN, state=TaskRunState.RUNNING, agent_slug='tunde')

        with self.assertRaisesMessage(TaskMutationError, 'waiting for a machine'):
            TaskRunService().try_again(task=self.task)


class SupersededAttemptTests(TestCase):
    def test_should_stop_a_try_that_a_wake_replaced(self) -> None:
        from apps.ai.tasks.implement_task import run_task_implementation

        _, _, task = seed_teammate_task()
        run = TaskRun.objects.create(
            task=task, kind=TaskRunKind.TURN, state=TaskRunState.QUEUED, agent_slug='tunde', attempt='newer',
        )

        with patch('apps.sprints.services.TaskRunService.execute') as execute:
            result = run_task_implementation.run(run_id=str(run.pk), attempt='')

        self.assertEqual(result['reason'], 'superseded')
        execute.assert_not_called()
