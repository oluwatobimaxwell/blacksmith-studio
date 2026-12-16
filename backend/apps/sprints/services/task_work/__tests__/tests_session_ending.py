"""A chat session asked to end: the ask kept on the run, and the session ended for it when its worker is gone."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.test import TestCase
from django.utils import timezone

from apps.sprints.models import RunPhase, RunStopReason, TaskRun, TaskRunState
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.task_work.run_inbox import RunInbox
from apps.sprints.services.task_work.run_signals import RunSignals
from apps.sprints.services.task_work.session_ending import FORCED, SessionEnding

TAKE_DOWN = 'apps.sprints.tasks.take_down_ended_session.delay'
SALVAGE = 'apps.sprints.services.task_work.session_ending.RunSalvage.save'
DISCARD = 'apps.sandboxes.tasks.discard_task_sandboxes.delay'
REBUILD = 'apps.sandboxes.tasks.rebuild_task_sandbox.delay'


class SessionEndingTests(TestCase):
    def setUp(self) -> None:
        _, _, self.task = seed_teammate_task()
        self.run = TaskRun.objects.create(
            task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde', state=TaskRunState.RUNNING,
            phase=RunPhase.WRITING, started_at=timezone.now(), last_seen_at=timezone.now(),
        )

    def _ask(self, **kwargs) -> None:
        with patch('apps.realtime_v2.RealtimeBus'):
            SessionEnding().ask(self.run, **kwargs)

    def test_should_keep_the_ask_on_the_run_for_the_page_and_the_session(self) -> None:
        self._ask()

        self.run.refresh_from_db()
        self.assertIsNotNone(self.run.end_asked_at)
        inbox = RunInbox(self.run)
        self.assertTrue(inbox.take_end())
        self.assertFalse(inbox.take_end())

    def test_should_keep_the_first_ask_when_asked_again(self) -> None:
        self._ask()
        self.run.refresh_from_db()
        first = self.run.end_asked_at

        self._ask()

        self.run.refresh_from_db()
        self.assertEqual(self.run.end_asked_at, first)

    def test_should_stop_a_session_ending_whose_worker_went_quiet(self) -> None:
        TaskRun.objects.filter(pk=self.run.pk).update(
            end_asked_at=timezone.now(), last_seen_at=timezone.now() - timedelta(minutes=5),
        )

        with patch(TAKE_DOWN) as take_down, patch('apps.realtime_v2.RealtimeBus'):
            ended = SessionEnding().end_unheard()

        self.run.refresh_from_db()
        self.assertEqual(ended, [str(self.run.pk)])
        self.assertEqual((self.run.state, self.run.message), (TaskRunState.CANCELLED, FORCED))
        self.assertEqual(self.run.stop_reason, RunStopReason.WORKER_LOST)
        take_down.assert_called_once_with(str(self.run.pk))

    def test_should_leave_a_session_ending_whose_worker_is_heard_from(self) -> None:
        TaskRun.objects.filter(pk=self.run.pk).update(end_asked_at=timezone.now())

        with patch(TAKE_DOWN) as take_down:
            ended = SessionEnding().end_unheard()

        self.assertEqual(ended, [])
        take_down.assert_not_called()

    def test_should_save_the_work_and_take_the_sandbox_of_a_session_it_stopped(self) -> None:
        with patch(SALVAGE) as salvage, patch(DISCARD) as discard:
            SessionEnding().take_down(self.run.pk)

        salvage.assert_called_once()
        discard.assert_called_once_with(task_id=str(self.task.pk))

    def test_should_start_a_fresh_sandbox_when_the_ending_was_to_rebuild(self) -> None:
        RunSignals(self.run.pk).rebuild()

        with patch(SALVAGE), patch(DISCARD) as discard, patch(REBUILD) as rebuild:
            SessionEnding().take_down(self.run.pk)

        discard.assert_not_called()
        rebuild.assert_called_once_with(task_id=str(self.task.pk))
