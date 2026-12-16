"""Runs whose worker died: heard from, caught, and carried on once."""

from __future__ import annotations

import time
from datetime import timedelta
from unittest.mock import patch

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.sprints.models import TaskRun, TaskRunState
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.task_work.dead_runs import CARRYING_ON, STOPPED, DeadRuns
from apps.sprints.services.task_work.run_heartbeat import RunHeartbeat

DISPATCH = 'apps.sprints.services.runs.task_run_service.TaskRunService.dispatch'
CARRY_ON = 'apps.sprints.tasks.carry_on_dead_run.delay'


class RunHeartbeatTests(TestCase):
    def setUp(self) -> None:
        _, _, task = seed_teammate_task()
        self.run = TaskRun.objects.create(task=task, kind=TaskRunKind.TURN, agent_slug='tunde', state=TaskRunState.RUNNING)

    def test_should_record_that_the_worker_is_alive(self) -> None:
        RunHeartbeat(self.run.pk).beat()

        self.run.refresh_from_db()
        self.assertIsNotNone(self.run.last_seen_at)

    def test_should_not_bring_a_finished_run_back(self) -> None:
        TaskRun.objects.filter(pk=self.run.pk).update(state=TaskRunState.SUCCEEDED)

        RunHeartbeat(self.run.pk).beat()

        self.assertIsNone(TaskRun.objects.get(pk=self.run.pk).last_seen_at)

    def test_should_beat_for_as_long_as_the_step_runs_and_stop_with_it(self) -> None:
        heartbeat = RunHeartbeat(self.run.pk, every=0.01)
        beats = []

        with patch.object(RunHeartbeat, 'beat', side_effect=lambda: beats.append(1)), \
                patch('apps.sprints.services.task_work.run_heartbeat.connection'):
            with heartbeat.kept():
                time.sleep(0.1)
            after = len(beats)
            time.sleep(0.05)

        self.assertGreater(after, 2)
        self.assertEqual(len(beats), after)


class DeadRunsSweepTests(TestCase):
    def setUp(self) -> None:
        _, _, self.task = seed_teammate_task()

    def _run(self, *, silent_for: timedelta, **fields) -> TaskRun:
        return TaskRun.objects.create(
            task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde', state=TaskRunState.RUNNING,
            started_at=timezone.now() - silent_for, **fields,
        )

    def _sweep(self):
        with patch(CARRY_ON) as carry_on, patch('apps.realtime_v2.RealtimeBus'), self.captureOnCommitCallbacks(execute=True):
            ended = DeadRuns().sweep()
        return ended, carry_on

    def test_should_mark_a_silent_run_ended_and_send_it_to_be_carried_on(self) -> None:
        dead = self._run(silent_for=timedelta(minutes=15))

        ended, carry_on = self._sweep()

        dead.refresh_from_db()
        self.assertEqual(ended, [str(dead.pk)])
        self.assertEqual((dead.state, dead.message), (TaskRunState.FAILED, CARRYING_ON))
        carry_on.assert_called_once_with(str(dead.pk))

    def test_should_leave_a_run_whose_worker_is_heard_from(self) -> None:
        alive = self._run(silent_for=timedelta(minutes=30), last_seen_at=timezone.now() - timedelta(minutes=2))

        ended, carry_on = self._sweep()

        alive.refresh_from_db()
        self.assertEqual((ended, alive.state), ([], TaskRunState.RUNNING))
        carry_on.assert_not_called()

    def test_should_tell_the_owner_when_a_carried_on_run_dies_too(self) -> None:
        first = TaskRun.objects.create(task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde', state=TaskRunState.FAILED)
        again = self._run(silent_for=timedelta(minutes=15), continues=first)

        self._sweep()

        again.refresh_from_db()
        self.assertEqual(again.message, STOPPED)


class DeadRunsCarryOnTests(TestCase):
    def setUp(self) -> None:
        _, _, self.task = seed_teammate_task()
        self.task.github_branch = 'feat/atl-7'
        self.task.save()
        dispatch = patch(DISPATCH)
        dispatch.start()
        self.addCleanup(dispatch.stop)

    def _dead(self, **fields) -> TaskRun:
        return TaskRun.objects.create(
            task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde', state=TaskRunState.FAILED, **fields,
        )

    def _carry_on(self, run: TaskRun):
        with patch('apps.sandboxes.services.SandboxService.salvage') as salvage, \
                patch('apps.realtime_v2.RealtimeBus'), self.captureOnCommitCallbacks(execute=True):
            carried = DeadRuns().carry_on(run.pk)
        return carried, salvage

    @override_settings(AGENT_SANDBOXES_ENABLED=True)
    def test_should_save_the_work_to_the_branch_and_then_carry_on(self) -> None:
        dead = self._dead()

        carried, salvage = self._carry_on(dead)

        self.assertEqual(salvage.call_args.kwargs['branch'], 'feat/atl-7')
        self.assertEqual(salvage.call_args.kwargs['message'], 'ATL-7: Add the reviews endpoint')
        self.assertEqual(
            (carried.continues, carried.kind, carried.state),
            (dead, TaskRunKind.TURN, TaskRunState.QUEUED),
        )

    @override_settings(AGENT_SANDBOXES_ENABLED=True)
    def test_should_save_the_work_but_not_carry_on_a_second_time(self) -> None:
        again = self._dead(continues=self._dead())

        carried, salvage = self._carry_on(again)

        salvage.assert_called_once()
        self.assertIsNone(carried)

    def test_should_run_where_a_dead_runs_sandbox_can_be_reached(self) -> None:
        """Only the codebase worker can reach into a sandbox to save its work."""
        from apps.sprints.tasks import carry_on_dead_run, sweep_dead_runs

        self.assertEqual(carry_on_dead_run.queue, 'codebase')
        self.assertIsNone(getattr(sweep_dead_runs, 'queue', None))


class DeadRunAskedToEndTests(TestCase):
    def test_should_end_a_dead_run_that_was_ending_rather_than_carry_it_on(self) -> None:
        _, _, task = seed_teammate_task()
        run = TaskRun.objects.create(
            task=task, kind=TaskRunKind.TURN, agent_slug='tunde', state=TaskRunState.RUNNING,
            started_at=timezone.now() - timedelta(minutes=15), end_asked_at=timezone.now() - timedelta(minutes=14),
        )

        with patch(CARRY_ON) as carry_on, patch('apps.sprints.tasks.take_down_ended_session.delay') as take_down, \
                patch('apps.realtime_v2.RealtimeBus'):
            ended = DeadRuns().sweep()

        run.refresh_from_db()
        self.assertEqual(ended, [str(run.pk)])
        self.assertEqual(run.state, TaskRunState.CANCELLED)
        carry_on.assert_not_called()
        take_down.assert_called_once_with(str(run.pk))
