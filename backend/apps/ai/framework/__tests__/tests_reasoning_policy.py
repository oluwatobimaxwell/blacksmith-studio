"""Whether a turn reasons first: only where the turn needs it, decided
before the first call from what is already in hand."""

from __future__ import annotations

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase

from apps.billing.__tests__.factories import make_user
from apps.projects.models import Project

from apps.ai.models import (
    AgentRun,
    Conversation,
    ConversationKind,
    Message,
    MessageAttachment,
    MessageRole,
)
from apps.ai.framework.runner.reasoning_policy import LONG_MESSAGE_CHARS, ReasoningPolicy


class _Tool:
    def __init__(self, name: str, is_write: bool) -> None:
        self.name = name
        self.is_write = is_write


TOOLS = [_Tool('read_task', False), _Tool('create_task', True)]


class _Decider:
    """Stands in for whatever `REASONING_DECIDER` names, and remembers
    what it was asked."""

    def __init__(self, verdict: bool | None) -> None:
        self.verdict = verdict
        self.asked: list[str] = []

    def should_reason(self, text, *, scope=None):
        self.asked.append(text)
        return self.verdict


class ReasoningPolicyTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='reason@x.io')
        self.project = Project.objects.create(
            user=self.user, name='Lendkit', archetype='startup-senior',
            specialization='fullstack', setup_path='new',
        )

    def _policy(self, kind: str = ConversationKind.ONE_TO_ONE, verdict: bool | None = False) -> ReasoningPolicy:
        self.conversation = Conversation.objects.create(kind=kind, project=self.project)
        self.run = AgentRun.objects.create(conversation=self.conversation, agent_slug='adaeze')
        self.decider = _Decider(verdict)
        return ReasoningPolicy(self.conversation, self.run, TOOLS, decider=self.decider)

    def _said(self, text: str) -> Message:
        return Message.objects.create(
            conversation=self.conversation, role=MessageRole.USER,
            content_blocks=[{'type': 'text', 'text': text}], sender_user=self.user,
        )

    def _agent_called(self, tool: str) -> None:
        Message.objects.create(
            conversation=self.conversation, role=MessageRole.ASSISTANT, produced_by_run=self.run,
            content_blocks=[{'type': 'tool_use', 'id': 't1', 'name': tool, 'input': {}}],
        )

    def test_should_answer_an_everyday_question_straight_away(self) -> None:
        policy = self._policy()
        self.assertFalse(policy.for_turn(self._said('What should I work on next?')))

    def test_should_reason_in_a_thread_made_for_careful_work(self) -> None:
        policy = self._policy(ConversationKind.KICKOFF)
        self.assertTrue(policy.for_turn(self._said('Looks good')))

    def test_should_reason_over_a_long_message(self) -> None:
        policy = self._policy()
        self.assertTrue(policy.for_turn(self._said('x' * (LONG_MESSAGE_CHARS + 1))))

    def test_should_reason_over_code(self) -> None:
        policy = self._policy()
        self.assertTrue(policy.for_turn(self._said('Why does this fail?\n```py\nx = 1\n```')))

    def test_should_reason_over_an_attachment(self) -> None:
        policy = self._policy()
        message = self._said('Have a look')
        MessageAttachment.objects.create(
            message=message, file=SimpleUploadedFile('notes.md', b'# notes'), original_name='notes.md',
        )
        self.assertTrue(policy.for_turn(message))

    def test_should_keep_reasoning_while_the_agent_is_changing_things(self) -> None:
        policy = self._policy()
        self._said('Add a ticket for the login page')
        self._agent_called('create_task')
        self.assertTrue(policy.for_turn(self._said('Now make it high priority')))

    def test_should_not_count_reading_as_changing_things(self) -> None:
        policy = self._policy()
        self._said('What is on my plate?')
        self._agent_called('read_task')
        self.assertFalse(policy.for_turn(self._said('Thanks')))

    def test_should_look_only_at_the_last_turn(self) -> None:
        policy = self._policy()
        self._said('Add a ticket')
        self._agent_called('create_task')
        self._said('What is on my plate?')
        self._agent_called('read_task')
        self.assertFalse(policy.for_turn(self._said('Thanks')))

    def test_should_answer_small_talk_without_asking_the_decider(self) -> None:
        policy = self._policy(verdict=True)
        self.assertFalse(policy.for_turn(self._said('ok cool, will do')))
        self.assertEqual(self.decider.asked, [])

    def test_should_reason_when_the_decider_calls_it_a_hard_question(self) -> None:
        policy = self._policy(verdict=True)
        question = 'Is it faster to use UUIDs or integer IDs as primary keys in Postgres?'
        self.assertTrue(policy.for_turn(self._said(question)))
        self.assertEqual(self.decider.asked, [question])

    def test_should_answer_straight_away_when_the_decider_cannot_say(self) -> None:
        policy = self._policy(verdict=None)
        self.assertFalse(policy.for_turn(self._said('Does Django cache a queryset between requests?')))

    def test_should_not_ask_the_decider_when_the_rules_already_say_reason(self) -> None:
        policy = self._policy(ConversationKind.KICKOFF, verdict=False)
        self.assertTrue(policy.for_turn(self._said('What goes first?')))
        self.assertEqual(self.decider.asked, [])
