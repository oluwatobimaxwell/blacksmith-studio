"""A stage agent's run that fails on an automatic stage: tried again when it stopped on our side, else its ticket goes
back to its owner, who unblocks it to start the stage again."""

from __future__ import annotations

from apps.sprints.flow.__tests__._flow_tester_case import FlowTesterCase
from apps.sprints.flow.lifecycle.actions.failed_stage_run import FailedStageRun
from apps.sprints.flow.lifecycle.work.ticket_workspace import UNBLOCK
from apps.sprints.flow.services.flow_block import FlowBlock
from apps.sprints.models import FlowActionRunStatus, RunStopReason, TaskRun, TaskRunState
from apps.sprints.services.runs.task_run_service import TaskRunService


class FlowFailedRunTests(FlowTesterCase):
    def fail_turn(self, task, *, stop_reason: str = '') -> None:
        """The tester's turn ends failed: for its machine when `stop_reason`, else for the agent stopping."""
        turn = self.live_turn(task)
        TaskRun.objects.filter(pk=turn.pk).update(stop_reason=stop_reason, message='The sandbox stopped responding.')
        turn.refresh_from_db()
        with self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(turn, TaskRunState.FAILED)

    def test_should_try_a_run_whose_machine_stopped_responding_again_and_leave_the_ticket_with_its_agent(self) -> None:
        task = self.tested()

        self.fail_turn(task, stop_reason=RunStopReason.UNRESPONSIVE)

        statuses = list(self.runs_of_tester(task).values_list('status', flat=True))
        self.assertEqual(statuses[0], FlowActionRunStatus.FAILED)
        self.assertEqual(len(statuses), 2)
        task.refresh_from_db()
        self.assertEqual(task.blocked_reason, '')

    def test_should_hand_the_ticket_back_once_the_run_failed_on_our_side_past_its_retries(self) -> None:
        task = self.tested()

        for _ in range(FailedStageRun.RETRIES + 1):
            self.fail_turn(task, stop_reason=RunStopReason.UNRESPONSIVE)

        self.assertEqual(self.runs_of_tester(task).count(), FailedStageRun.RETRIES + 1)
        task.refresh_from_db()
        self.assertEqual(task.blocked_by_agent_slug, self.tester)
        self.assertIn(UNBLOCK, task.blocked_reason)

    def test_should_hand_the_ticket_back_at_once_when_its_agent_failed_for_its_own_reasons(self) -> None:
        task = self.tested()

        self.fail_turn(task)

        self.assertEqual(self.runs_of_tester(task).count(), 1)
        task.refresh_from_db()
        self.assertEqual(task.blocked_by_agent_slug, self.tester)
        self.assertIn('The sandbox stopped responding.', task.blocked_reason)

    def test_should_start_the_stage_again_when_its_owner_unblocks_a_ticket_an_agent_handed_back(self) -> None:
        task = self.tested()
        self.fail_turn(task)

        with self.captureOnCommitCallbacks(execute=True):
            FlowBlock().unblock(actor=self.actor, task=task)

        self.assertEqual(self.runs_of_tester(task).count(), 2)
        self.assertIn(self.runs_of_tester(task).last().status, (FlowActionRunStatus.QUEUED, FlowActionRunStatus.RUNNING))

    def test_should_leave_a_ticket_a_person_blocked_be_when_its_agent_had_finished_its_part(self) -> None:
        task = self.tested()
        self.mark_all(task)
        self.end_turn(task)
        task.refresh_from_db()
        FlowBlock().block(actor=self.actor, task=task, reason='Waiting on the designer.')

        with self.captureOnCommitCallbacks(execute=True):
            FlowBlock().unblock(actor=self.actor, task=task)

        self.assertEqual(self.runs_of_tester(task).count(), 1)
