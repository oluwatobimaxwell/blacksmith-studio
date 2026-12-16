"""How a turn that changed nothing is written down."""

from __future__ import annotations

from django.test import TestCase

from services.developer.implement.result import ImplementPass

from apps.sprints.models import RunStopReason, TaskRun, TaskRunState
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.task_work.steps.turn_step import TurnStep

SAID = 'The list is already paginated in `views.py`, so there is nothing to change.'
UNCHANGED = ImplementPass.refused(ImplementPass.NO_CHANGE, 'I read the code but did not end up changing anything.')


class TurnStepSettleTests(TestCase):
    def setUp(self) -> None:
        _user, _project, self.task = seed_teammate_task()
        self.run = TaskRun.objects.create(
            task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde', state=TaskRunState.RUNNING,
        )

    def _settled(self, text: str) -> TaskRun:
        TurnStep(TaskRunService())._settle(self.run, {'outcome': UNCHANGED, 'text': text})
        self.run.refresh_from_db()
        return self.run

    def test_should_keep_the_teammates_reply_when_it_changed_nothing(self) -> None:
        run = self._settled(SAID)

        self.assertEqual((run.state, run.message, run.summary), (TaskRunState.NO_CHANGE, SAID, SAID))

    def test_should_fall_back_to_the_outcome_when_nothing_was_said(self) -> None:
        run = self._settled('')

        self.assertEqual(run.message, UNCHANGED.message)

    def test_should_say_the_sandbox_stopped_responding_in_a_way_the_chat_can_tell_apart(self) -> None:
        silent = ImplementPass.refused(ImplementPass.UNRESPONSIVE, 'The sandbox stopped responding.')

        TurnStep(TaskRunService())._settle(self.run, {'outcome': silent})

        self.run.refresh_from_db()
        self.assertEqual(
            (self.run.state, self.run.stop_reason, self.run.message),
            (TaskRunState.FAILED, RunStopReason.UNRESPONSIVE, 'The sandbox stopped responding.'),
        )
