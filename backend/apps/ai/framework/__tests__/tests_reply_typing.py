"""What the agent is writing in a conversation reaches the reader as it
is written, and is put away only once the message it became is saved."""

from __future__ import annotations

from typing import Any
from unittest.mock import patch

from django.test import TestCase

from apps.billing.__tests__.factories import make_user
from apps.projects.models import Project

from studio.agent import StudioAgent
from apps.ai.models import (
    AgentRun,
    Conversation,
    ConversationKind,
    ConversationParticipant,
    Message,
    MessageRole,
    ParticipantRole,
)
from apps.ai.framework.context import AgentContext
from apps.ai.framework.models.providers.base import LLMProvider, ProviderResponse
from apps.ai.framework.runner import AgentRunner


class _WritingLLM(LLMProvider):
    """Writes its reply a piece at a time, then returns it whole."""

    vendor = 'stub'

    def __init__(self) -> None:
        self._model = 'stub'

    def generate(self, *, on_text=None, reasoning=True, **_kwargs: Any) -> ProviderResponse:
        self.reasoning = reasoning
        for piece in ('Sprint 1 ', 'is live.'):
            on_text(piece)
        return ProviderResponse(
            content_blocks=[{'type': 'text', 'text': 'Sprint 1 is live.'}],
            stop_reason='end_turn', input_tokens=10, output_tokens=5,
        )


class ReplyTypingTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='typing@x.io')
        self.project = Project.objects.create(
            user=self.user, name='Lendkit', archetype='startup-senior',
            specialization='fullstack', setup_path='new',
        )
        self.conversation = Conversation.objects.create(
            kind=ConversationKind.ONE_TO_ONE, project=self.project,
        )
        ConversationParticipant.objects.create(
            conversation=self.conversation, user=self.user, role_in_convo=ParticipantRole.OWNER,
        )
        ConversationParticipant.objects.create(conversation=self.conversation, agent_slug='agent')
        self.run = AgentRun.objects.create(conversation=self.conversation, agent_slug='agent')

    def _run_turn(self, llm: '_WritingLLM | None' = None) -> list[tuple[str, int]]:
        """Each text sent, with how many replies were saved when it went."""
        sent: list[tuple[str, int]] = []

        def publish(to, action, **data):
            saved = Message.objects.filter(
                conversation=self.conversation, role=MessageRole.ASSISTANT,
            ).count()
            sent.append((data['text'], saved))
            self.assertEqual((to, action, data['run_id'], data['agent_slug']),
                             (self.conversation.pk, 'typing', str(self.run.pk), 'agent'))

        ctx = AgentContext(user=self.user, project=self.project, conversation=self.conversation, run=self.run)
        with patch('apps.realtime_v2.RealtimeBus.conversation_typing.publish', side_effect=publish):
            AgentRunner(StudioAgent(), ctx, provider=llm or _WritingLLM()).execute([{'type': 'text', 'text': 'hi'}])
        return sent

    def test_should_send_the_reply_as_it_is_written(self) -> None:
        self.assertEqual(self._run_turn()[0], ('Sprint 1 ', 0))

    def test_should_put_it_away_only_after_the_message_is_saved(self) -> None:
        self.assertEqual(self._run_turn()[-1], ('', 1))

    def test_should_answer_an_everyday_message_without_reasoning(self) -> None:
        llm = _WritingLLM()
        self._run_turn(llm)
        self.assertFalse(llm.reasoning)
