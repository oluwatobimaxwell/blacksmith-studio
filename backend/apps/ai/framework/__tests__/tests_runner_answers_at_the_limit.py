"""A teammate that keeps reading still answers: its last step is a reply in words, never a turn that ends with none."""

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


class _KeepsReadingLLM(LLMProvider):
    """Reads another file every step, until it is told to answer."""

    vendor = 'stub'

    def __init__(self) -> None:
        self._model = 'stub'
        self.choices: list[Any] = []

    def generate(self, *, tool_choice=None, **_kwargs: Any) -> ProviderResponse:
        self.choices.append(tool_choice)
        if tool_choice == {'type': 'none'}:
            return ProviderResponse(content_blocks=[{'type': 'text', 'text': 'Login posts to /api/auth/login.'}],
                                    stop_reason='end_turn', input_tokens=10, output_tokens=5)
        step = len(self.choices)
        return ProviderResponse(
            content_blocks=[{'type': 'tool_use', 'id': f't-{step}', 'name': 'read_file', 'input': {'path': f'src/{step}.ts'}}],
            stop_reason='tool_use', input_tokens=10, output_tokens=5,
        )


class AnswersAtTheLimitTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='reader@x.io')
        self.project = Project.objects.create(
            user=self.user, name='Lendkit', archetype='startup-senior', specialization='fullstack', setup_path='new',
        )
        self.conversation = Conversation.objects.create(kind=ConversationKind.ONE_TO_ONE, project=self.project)
        ConversationParticipant.objects.create(conversation=self.conversation, user=self.user, role_in_convo=ParticipantRole.OWNER)
        ConversationParticipant.objects.create(conversation=self.conversation, agent_slug='agent')
        self.run = AgentRun.objects.create(conversation=self.conversation, agent_slug='agent')

    def test_should_answer_in_words_on_its_last_step_rather_than_end_with_no_reply(self) -> None:
        llm = _KeepsReadingLLM()
        ctx = AgentContext(user=self.user, project=self.project, conversation=self.conversation, run=self.run)

        with patch('apps.realtime_v2.RealtimeBus.conversation_typing.publish'):
            AgentRunner(StudioAgent(), ctx, provider=llm).execute([{'type': 'text', 'text': 'How does login work?'}])

        self.assertEqual(len(llm.choices), AgentRunner.MAX_TOOL_LOOPS)
        self.assertEqual(llm.choices[-1], {'type': 'none'})
        last = Message.objects.filter(conversation=self.conversation, role=MessageRole.ASSISTANT).order_by('-created_at').first()
        self.assertEqual(last.content_blocks, [{'type': 'text', 'text': 'Login posts to /api/auth/login.'}])
