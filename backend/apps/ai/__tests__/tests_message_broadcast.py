"""Behaviour for sending chat messages to the frontend.

A conversational message goes to its conversation's channel, whole,
when it is created and each time it is edited or unsent. Internal
tool-result rows and tool-call-only turns are not sent.

`ChannelPublisher.publish` is patched as the sink, and the
`transaction.on_commit` deferral is driven with
`captureOnCommitCallbacks`, so the assertions see exactly what would
reach the channel layer.
"""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase

from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser

from apps.ai.models import (
    Conversation,
    ConversationKind,
    ConversationParticipant,
    Message,
    MessageRole,
)

SINK = 'apps.realtime_v2.publisher.ChannelPublisher.publish'


def _user(email: str, first: str = 'U') -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name=first,
    )


class MessageBroadcastTests(TestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com', 'Ada')
        self.project = Project.objects.create(
            user=self.owner, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        self.member = _user('member@example.com', 'Bee')
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
            specialization=Specialization.BACKEND,
        )
        self.convo = Conversation.objects.create(
            kind=ConversationKind.ONE_TO_ONE, project=self.project,
        )
        ConversationParticipant.objects.create(
            conversation=self.convo, user=self.owner,
        )
        ConversationParticipant.objects.create(
            conversation=self.convo, user=self.member,
        )

    def _create(self, **fields) -> tuple[Message, list]:
        """Create a message and return it with what reached the sink."""
        with patch(SINK) as publish:
            with self.captureOnCommitCallbacks(execute=True):
                message = Message.objects.create(conversation=self.convo, **fields)
        return message, publish.call_args_list

    def test_should_send_a_human_message_whole_to_its_conversation(self) -> None:
        message, calls = self._create(
            role=MessageRole.USER, sender_user=self.owner,
            content_blocks=[{'type': 'text', 'text': 'ping'}],
        )

        channel, event, data = calls[0].args
        self.assertEqual(channel.name, f'conv:{self.convo.id}')
        self.assertEqual(event, 'conversation')
        self.assertEqual(data['action'], 'created')
        self.assertEqual(data['message']['id'], str(message.id))
        self.assertEqual(data['message']['content_blocks'], [{'type': 'text', 'text': 'ping'}])
        self.assertEqual(data['message']['sender']['id'], self.owner.id)

    def test_should_notify_every_other_person_on_their_own_channel(self) -> None:
        _, calls = self._create(
            role=MessageRole.USER, sender_user=self.owner,
            content_blocks=[{'type': 'text', 'text': 'ping'}],
        )

        notices = [call.args for call in calls[1:]]
        self.assertEqual([channel.name for channel, _, _ in notices], [f'user:{self.member.id}'])
        _, event, data = notices[0]
        self.assertEqual(event, 'conversation')
        self.assertEqual(data, {
            'action': 'created',
            'conversation_id': self.convo.id,
            'project_id': self.project.id,
        })

    def test_should_send_assistant_replies_and_notify_every_human(self) -> None:
        _, calls = self._create(
            role=MessageRole.ASSISTANT, content_blocks=[{'type': 'text', 'text': 'hi'}],
        )

        self.assertEqual(calls[0].args[2]['action'], 'created')
        self.assertEqual(
            sorted(call.args[0].name for call in calls[1:]),
            sorted([f'user:{self.owner.id}', f'user:{self.member.id}']),
        )

    def test_should_skip_internal_tool_result_rows(self) -> None:
        # role=user with no sender = an internal tool-result row.
        _, calls = self._create(
            role=MessageRole.USER, content_blocks=[{'type': 'text', 'text': 'tool output'}],
        )

        self.assertEqual(calls, [])

    def test_should_skip_assistant_rows_with_no_visible_text(self) -> None:
        _, calls = self._create(
            role=MessageRole.ASSISTANT,
            content_blocks=[{'type': 'tool_use', 'name': 'read_project', 'input': {}}],
        )

        self.assertEqual(calls, [])

    def test_should_not_resend_on_a_plain_save(self) -> None:
        message, _ = self._create(
            role=MessageRole.USER, sender_user=self.owner,
            content_blocks=[{'type': 'text', 'text': 'ping'}],
        )
        with patch(SINK) as publish:
            with self.captureOnCommitCallbacks(execute=True):
                message.content_blocks = [{'type': 'text', 'text': 'edited'}]
                message.save()

        publish.assert_not_called()

    def test_should_send_the_changed_message_on_edit_and_unsend(self) -> None:
        from apps.ai.services.agent_service import AgentService

        message, _ = self._create(
            role=MessageRole.USER, sender_user=self.owner,
            content_blocks=[{'type': 'text', 'text': 'ping'}],
        )
        service = AgentService()
        steps = (
            lambda: service.edit_human_message(
                user=self.owner, conversation_id=str(self.convo.id),
                message_id=str(message.id), content='edited',
            ),
            lambda: service.unsend_human_message(
                user=self.owner, conversation_id=str(self.convo.id),
                message_id=str(message.id),
            ),
        )
        sent = []
        for step in steps:
            with patch(SINK) as publish:
                with self.captureOnCommitCallbacks(execute=True):
                    step()
            channels = [call.args[0].name for call in publish.call_args_list]
            self.assertEqual(channels, [f'conv:{self.convo.id}', f'user:{self.member.id}'])
            sent.append(publish.call_args_list[0].args[2])

        self.assertEqual([data['action'] for data in sent], ['updated', 'updated'])
        self.assertEqual(sent[0]['message']['content_blocks'][0]['text'], 'edited')
        self.assertTrue(sent[1]['message']['is_deleted'])
        self.assertEqual(sent[1]['message']['content_blocks'], [])
