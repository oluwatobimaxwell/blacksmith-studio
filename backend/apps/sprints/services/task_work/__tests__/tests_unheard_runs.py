"""Turns waiting to start that nothing tries: woken, or ended once they have waited past every try."""

from datetime import timedelta
from unittest.mock import patch

from django.test import TestCase
from django.utils import timezone

from apps.ai.tasks.implement_task import run_task_implementation
from apps.sprints.models import TaskRun, TaskRunState
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.runs.task_run_service import COULD_NOT_START
from apps.sprints.services.task_work.unheard_runs import NEVER_STARTED, UnheardRuns
from apps.sprints.utils.enums import TaskRunKind

ENQUEUE = 'apps.sprints.services.task_work.run_waker.RunWaker._enqueue'
LOAD = 'apps.sprints.services.runs.task_run_service.TaskRunService.load'


class UnheardRunsTests(TestCase):
    def setUp(self) -> None:
        _, _, self.task = seed_teammate_task()

    def run_written(self, *, ago: timedelta, made_ago: timedelta | None = None, state=TaskRunState.QUEUED) -> TaskRun:
        run = TaskRun.objects.create(task=self.task, kind=TaskRunKind.TURN, state=state, agent_slug='tunde')
        now = timezone.now()
        TaskRun.objects.filter(pk=run.pk).update(updated_at=now - ago, created_at=now - (made_ago or ago))
        return run

    def sweep(self) -> list[str]:
        with patch(ENQUEUE) as enqueue, self.captureOnCommitCallbacks(execute=True):
            handled = UnheardRuns().sweep()
        self.enqueued = enqueue
        return handled

    def test_a_run_nothing_tries_is_woken(self) -> None:
        run = self.run_written(ago=timedelta(minutes=40))
        self.assertEqual(self.sweep(), [str(run.pk)])
        run.refresh_from_db()
        self.enqueued.assert_called_once_with(str(run.pk), run.attempt)
        self.assertEqual(run.state, TaskRunState.QUEUED)
        self.assertGreater(run.updated_at, timezone.now() - timedelta(minutes=1))

    def test_a_run_still_being_tried_is_left_alone(self) -> None:
        self.run_written(ago=timedelta(minutes=5))
        self.assertEqual(self.sweep(), [])
        self.enqueued.assert_not_called()

    def test_a_run_that_waited_past_every_try_is_ended(self) -> None:
        run = self.run_written(ago=timedelta(hours=1), made_ago=timedelta(hours=4))
        self.sweep()
        run.refresh_from_db()
        self.assertEqual((run.state, run.message), (TaskRunState.FAILED, NEVER_STARTED))
        self.enqueued.assert_not_called()

    def test_a_running_run_is_not_its_to_sweep(self) -> None:
        self.run_written(ago=timedelta(hours=1), state=TaskRunState.RUNNING)
        self.assertEqual(self.sweep(), [])


class StartThatRaisesTests(TestCase):
    """A start that raises before its turn is under way ends the run, rather than leaving it waiting."""

    def test_the_run_is_failed_saying_why(self) -> None:
        _, _, task = seed_teammate_task()
        run = TaskRun.objects.create(task=task, kind=TaskRunKind.TURN, agent_slug='tunde')
        with patch(LOAD, side_effect=RuntimeError('column does not exist')):
            answer = run_task_implementation.apply(kwargs={'run_id': str(run.pk), 'attempt': run.attempt}).get()
        run.refresh_from_db()
        self.assertEqual(answer['reason'], 'error')
        self.assertEqual((run.state, run.message), (TaskRunState.FAILED, COULD_NOT_START))
