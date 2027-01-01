"""A stage agent's part that stopped picks up where it stopped, once its owner or the chat's own agent hands it back to
it; a reply the model's provider kept refusing hands it back saying so."""

from __future__ import annotations

from apps.sprints.flow.__tests__._flow_tester_case import FlowTesterCase
from apps.sprints.flow.lifecycle.actions.flow_agent_runs import FlowAgentRuns
from apps.sprints.flow.lifecycle.stages.common.actions.stage_agent_action import StageAgentAction
from apps.sprints.flow.services.flow_block import FlowBlock
from apps.sprints.flow.services.moves.flow_ticket_moves import FlowTicketMoves
from apps.sprints.flow.services.stage_grant import StageGrant
from apps.sprints.models import FlowActionRunStatus, FlowRole, TaskRun, TaskRunState
from apps.sprints.utils.enums import TaskRunKind


class FlowStageResumeTests(FlowTesterCase):
    def refused_reply(self, turn: TaskRun) -> None:
        TaskRun.objects.filter(pk=turn.pk).update(reply_refused=True)
        turn.refresh_from_db()
        with self.captureOnCommitCallbacks(execute=True):
            FlowAgentRuns().replied(turn)

    def handed_back(self, task) -> None:
        self.end_turn(task)
        task.refresh_from_db()
        self.assertEqual(task.blocked_by_agent_slug, self.tester)

    def test_should_hand_back_saying_the_ai_service_kept_failing(self) -> None:
        task = self.tested()

        self.refused_reply(self.live_turn(task))

        self.assertEqual(self.run_of(task).status, FlowActionRunStatus.FAILED)
        task.refresh_from_db()
        self.assertEqual(task.blocked_by_agent_slug, self.tester)
        self.assertIn('The AI service kept failing', task.blocked_reason)

    def test_should_carry_on_where_it_stopped_in_the_same_round_once_unblocked(self) -> None:
        task = self.tested()
        self.handed_back(task)

        with self.captureOnCommitCallbacks(execute=True):
            FlowBlock().unblock(actor=self.actor, task=task, note='The chat ran the 2 cases locally.')
        self.run_actions(task.pk)

        brief = self.last_brief(task)
        self.assertTrue(self.run_of(task).resumes)
        self.assertIn(StageAgentAction.RESUME, brief)
        self.assertIn('So far 0 of 2 test cases passed', brief)
        self.assertIn('Meanwhile: The chat ran the 2 cases locally.', brief)
        self.assertNotIn('round 2', brief)

    def test_should_say_on_the_stages_move_why_its_agent_stopped_until_it_is_picked_up(self) -> None:
        task = self.tested()
        self.handed_back(task)
        task.refresh_from_db()

        stopped = FlowTicketMoves().of([task])[-1].stopped
        with self.captureOnCommitCallbacks(execute=True):
            FlowBlock().unblock(actor=self.actor, task=task)
        task.refresh_from_db()

        self.assertIn('stopped before every test case was run', stopped)
        self.assertEqual(FlowTicketMoves().of([task])[-1].stopped, '')

    def test_should_let_a_persons_own_turn_mark_the_testers_cases(self) -> None:
        task = self.tested()
        turn = self.live_turn(task)
        asked = TaskRun.objects.create(
            session=turn.session, kind=TaskRunKind.TURN, agent_slug=turn.agent_slug, state=TaskRunState.SUCCEEDED
        )

        self.assertIsNone(StageGrant.at_persons_word(asked, FlowRole.TESTER, task))
        self.assertIsNotNone(StageGrant.refusal(asked, FlowRole.TESTER, task))
