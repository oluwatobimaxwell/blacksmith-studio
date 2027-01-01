"""A person talking with a stage's agent while its part is open: their message reaches it, and its part waits for them
instead of ending on its reply."""

from __future__ import annotations

from apps.sprints.flow.__tests__._flow_tester_case import FlowTesterCase
from apps.sprints.flow.lifecycle.actions.flow_agent_runs import FlowAgentRuns
from apps.sprints.flow.lifecycle.stages.common.actions.stage_agent_action import StageAgentAction
from apps.sprints.models import FlowActionRunStatus, TaskMessage, TaskRun
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.services.runs.stage_turn import StageTurn


class FlowStageConversationTests(FlowTesterCase):
    def say(self, turn: TaskRun, body: str) -> None:
        TaskMessage.objects.create(session_id=turn.session_id, author=self.owner, body=body)

    def reply_ends(self, turn: TaskRun) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            FlowAgentRuns().replied(turn)

    def test_should_tell_the_stage_agent_a_person_may_talk_to_it(self) -> None:
        task = self.tested()

        self.assertIn(StageAgentAction.TALK, self.last_brief(task))

    def test_should_wait_for_a_person_who_wrote_to_the_stage_agent(self) -> None:
        task = self.tested()
        turn = self.live_turn(task)
        self.say(turn, 'Pause here and wait for me before you go on.')

        self.reply_ends(turn)

        self.assertEqual(self.run_of(task).status, FlowActionRunStatus.RUNNING)
        task.refresh_from_db()
        self.assertEqual(task.blocked_reason, '')

    def test_should_hand_back_when_the_stage_agent_stops_with_no_one_talking(self) -> None:
        task = self.tested()

        self.reply_ends(self.live_turn(task))

        self.assertEqual(self.run_of(task).status, FlowActionRunStatus.FAILED)
        task.refresh_from_db()
        self.assertEqual(task.blocked_by_agent_slug, self.tester)

    def test_should_keep_waiting_for_the_person_once_the_stage_agents_session_closes(self) -> None:
        task = self.tested()
        turn = self.live_turn(task)
        self.say(turn, 'Pause here and wait for me before you go on.')
        self.reply_ends(turn)

        self.end_turn(task)

        self.assertEqual(self.run_of(task).status, FlowActionRunStatus.RUNNING)
        task.refresh_from_db()
        self.assertEqual(task.blocked_reason, '')

    def test_should_give_a_persons_message_to_the_stage_agent_waiting_on_them(self) -> None:
        task = self.tested()
        turn = self.live_turn(task)
        self.say(turn, 'Pause here and wait for me before you go on.')
        self.reply_ends(turn)
        self.end_turn(task)

        with self.captureOnCommitCallbacks(execute=True):
            ProjectSessionService().send(turn.session, author=self.owner, body='Carry on where you left off.')

        resumed = self.live_turn(task)
        self.assertNotEqual(resumed.pk, turn.pk)
        self.assertEqual(resumed.agent_slug, self.tester)
        self.assertTrue(StageTurn.of(resumed).is_of('tester', task))
        self.assertEqual(FlowAgentRuns.waiting_on(resumed), [self.run_of(task)])
