"""A run's message handed out again: it runs only what is still waiting to."""

from __future__ import annotations

from contextlib import nullcontext
from unittest.mock import patch

from django.db import IntegrityError, transaction
from django.test import TestCase

from apps.sprints.models import TaskRun, TaskRunState, TaskStatus
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.runs.task_run_service import TaskRunService

STEP = 'apps.sprints.services.task_work.steps.TurnStep.execute'
HEARTBEAT = 'apps.sprints.services.task_work.run_heartbeat.RunHeartbeat.kept'


class RedeliveredRunTests(TestCase):
    def setUp(self) -> None:
        _, _, self.task = seed_teammate_task()

    def _run(self, state: str = TaskRunState.QUEUED, kind: str = TaskRunKind.TURN) -> TaskRun:
        return TaskRun.objects.create(task=self.task, kind=kind, agent_slug='tunde', state=state)

    def _execute(self, run: TaskRun, step: str = STEP):
        with patch(step) as step, patch(HEARTBEAT, nullcontext), patch('apps.realtime_v2.RealtimeBus'):
            result = TaskRunService().execute(TaskRunService.load(str(run.pk)))
        return result, step

    def test_should_not_run_again_a_run_that_already_ended(self) -> None:
        run = self._run(TaskRunState.FAILED)

        result, step = self._execute(run)

        step.assert_not_called()
        self.assertEqual(result['state'], TaskRunState.FAILED)
        self.assertEqual(TaskRun.objects.get(pk=run.pk).state, TaskRunState.FAILED)

    def test_should_not_run_a_run_another_worker_is_already_running(self) -> None:
        run = self._run(TaskRunState.RUNNING)

        _, step = self._execute(run)

        step.assert_not_called()

    def test_should_call_off_a_waiting_run_once_the_ticket_is_closed(self) -> None:
        run = self._run()
        self.task.status = TaskStatus.DONE
        self.task.save(update_fields=['status'])

        _, step = self._execute(run)

        step.assert_not_called()
        self.assertEqual(TaskRun.objects.get(pk=run.pk).state, TaskRunState.CANCELLED)

    def test_should_run_work_asked_for_after_the_ticket_closed(self) -> None:
        from datetime import timedelta

        from django.utils import timezone

        self.task.status = TaskStatus.DONE
        self.task.completed_at = timezone.now() - timedelta(hours=2)
        self.task.save(update_fields=['status', 'completed_at'])
        run = self._run()

        _, step = self._execute(run)

        step.assert_called_once()

    def test_should_never_hold_two_live_runs_on_a_ticket(self) -> None:
        self._run()

        with self.assertRaises(IntegrityError), transaction.atomic():
            self._run(TaskRunState.RUNNING)

    def test_should_refuse_to_queue_behind_a_live_run(self) -> None:
        self._run()

        with self.assertRaisesMessage(TaskMutationError, 'already has a run going'):
            TaskRunService().queue(self.task, TaskRunKind.TURN, agent_slug='tunde')

    def test_should_run_the_run_that_is_waiting_to_start(self) -> None:
        run = self._run()

        _, step = self._execute(run)

        step.assert_called_once()
