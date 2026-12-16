"""A tool call worth a card has its result kept on its message and sent
to the open thread; every other call is left alone."""

from __future__ import annotations

import json
from unittest import mock

from django.test import TestCase

from apps.projects.models import Project
from apps.users.models import CustomUser

from apps.ai.models import AgentRun, Conversation, ConversationKind, Message, MessageRole
from apps.ai.framework.runner.tool_cards import ToolCards


def _project() -> Project:
    user = CustomUser.objects.create_user(email='cards@x.io', password='x', first_name='Ada')
    return Project.objects.create(
        user=user, name='Lendkit', archetype='startup-senior',
        specialization='fullstack', setup_path='new',
    )


def _dm(project: Project, agent: str = 'agent') -> Conversation:
    convo = Conversation.objects.create(kind=ConversationKind.ONE_TO_ONE, project=project)
    AgentRun.objects.create(conversation=convo, agent_slug=agent)
    return convo


def _call(convo: Conversation, name: str, call_id: str = 'toolu_1') -> Message:
    return Message.objects.create(
        conversation=convo, role=MessageRole.ASSISTANT,
        content_blocks=[{'type': 'tool_use', 'id': call_id, 'name': name, 'input': {}}],
    )


def _result(content: object, call_id: str = 'toolu_1', **extra: object) -> dict:
    text = content if isinstance(content, str) else json.dumps(content)
    return {'type': 'tool_result', 'tool_use_id': call_id, 'content': text, **extra}


@mock.patch('apps.ai.framework.runner.tool_cards.broadcast_message_updated')
class ToolCardsTests(TestCase):
    def setUp(self) -> None:
        self.convo = _dm(_project())

    def test_should_keep_the_tasks_a_draft_made_and_send_the_message_again(self, broadcast) -> None:
        message = _call(self.convo, 'draft_sprint_tasks')
        task = {'id': 't-1', 'sprint_id': 's-1', 'code': 'LND-1', 'title': 'Sign in', 'description': 'long'}

        ToolCards().stamp(message, [_result({'ok': True, 'count': 1, 'tasks': [task]})])

        message.refresh_from_db()
        self.assertEqual(message.tool_cards['toolu_1'], {
            'tool': 'draft_sprint_tasks', 'ok': True,
            'tasks': [{'id': 't-1', 'sprint_id': 's-1', 'code': 'LND-1', 'title': 'Sign in'}],
        })
        broadcast.assert_called_once_with(message)

    def test_should_show_a_tools_own_refusal(self, broadcast) -> None:
        message = _call(self.convo, 'add_task')

        ToolCards().stamp(message, [_result({'ok': False, 'reason': 'x', 'message': 'That sprint is closed.'})])

        message.refresh_from_db()
        self.assertEqual(message.tool_cards['toolu_1'], {'tool': 'add_task', 'ok': False, 'message': 'That sprint is closed.'})

    def test_should_hide_an_exception_behind_a_plain_failure(self, broadcast) -> None:
        message = _call(self.convo, 'add_task')

        ToolCards().stamp(message, [_result('KeyError: sprint_id', is_error=True)])

        message.refresh_from_db()
        self.assertEqual(message.tool_cards['toolu_1'], {'tool': 'add_task', 'ok': False})

    def test_should_leave_a_call_with_no_card_alone(self, broadcast) -> None:
        message = _call(self.convo, 'read_tasks')

        ToolCards().stamp(message, [_result({'ok': True, 'tasks': []})])

        message.refresh_from_db()
        self.assertEqual(message.tool_cards, {})
        broadcast.assert_not_called()
