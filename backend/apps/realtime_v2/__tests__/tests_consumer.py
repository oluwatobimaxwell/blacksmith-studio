from __future__ import annotations

import uuid

from asgiref.sync import async_to_sync
from channels.testing import WebsocketCommunicator
from django.core.cache import cache
from django.test import TransactionTestCase, override_settings
from rest_framework_simplejwt.tokens import AccessToken

from apps.ai.models import (
    Call, CallParticipant, Conversation, ConversationKind, ConversationParticipant,
)
from apps.realtime_v2 import Channel, ChannelPublisher, EventType
from apps.realtime_v2.consumer import ChannelConsumer
from apps.realtime_v2.presence import Presence
from apps.sprints.__tests__.factories import make_project, make_user


@override_settings(
    CHANNEL_LAYERS={'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}},
)
class ChannelConsumerTests(TransactionTestCase):
    def setUp(self) -> None:
        self.user = make_user(email='reader@x.io')
        self.project = make_project(self.user)
        self.stranger = make_user(email='stranger@x.io')
        self.conversation = Conversation.objects.create(
            kind=ConversationKind.ONE_TO_ONE, project=self.project,
        )
        ConversationParticipant.objects.create(conversation=self.conversation, user=self.user)
        self.guest = make_user(email='guest@x.io')
        self.call = Call.objects.create(user=self.user, project=self.project)
        CallParticipant.objects.create(call=self.call, user=self.guest)

    @staticmethod
    async def _open(user):
        token = str(AccessToken.for_user(user))
        comm = WebsocketCommunicator(ChannelConsumer.as_asgi(), f'/ws/v2/?token={token}')
        connected, _ = await comm.connect()
        assert connected
        assert await comm.receive_json_from() == {'type': 'ready', 'channels': [f'user:{user.id}']}
        return comm

    @staticmethod
    async def _ask(comm, **request):
        await comm.send_json_to(request)
        return await comm.receive_json_from()

    def test_should_refuse_a_connection_without_a_token(self) -> None:
        async def _go():
            comm = WebsocketCommunicator(ChannelConsumer.as_asgi(), '/ws/v2/')
            result = await comm.connect()
            await comm.disconnect()
            return result

        connected, code = async_to_sync(_go)()

        self.assertFalse(connected)
        self.assertEqual(code, 4401)

    def test_should_mark_the_person_here_when_their_tab_says_so(self) -> None:
        async def _go():
            comm = await self._open(self.user)
            reply = await self._ask(comm, type='here', ref='1')
            await comm.disconnect()
            return reply

        self.addCleanup(cache.clear)
        self.assertFalse(Presence.is_here(self.user.id))
        self.assertEqual(async_to_sync(_go)(), {'type': 'ok', 'ref': '1'})
        self.assertTrue(Presence.is_here(self.user.id))
        self.assertFalse(Presence.is_here(self.stranger.id))

    def test_should_start_every_socket_joined_to_its_own_user_channel(self) -> None:
        async def _go():
            comm = await self._open(self.user)
            await ChannelPublisher.apublish(Channel.parse(f'user:{self.user.id}'), EventType.CONVERSATION)
            received = await comm.receive_json_from()
            await comm.disconnect()
            return received

        self.assertEqual(async_to_sync(_go)()['event'], 'conversation')

    def test_should_let_a_member_join_their_project_channel(self) -> None:
        async def _go():
            comm = await self._open(self.user)
            reply = await self._ask(comm, type='join', channel=f'project:{self.project.id}', ref='1')
            await comm.disconnect()
            return reply

        reply = async_to_sync(_go)()

        self.assertEqual(reply, {'type': 'ok', 'ref': '1', 'channel': f'project:{self.project.id}'})

    def test_should_let_a_participant_join_their_conversation_channel(self) -> None:
        async def _go():
            comm = await self._open(self.user)
            reply = await self._ask(comm, type='join', channel=f'conv:{self.conversation.id}')
            await comm.disconnect()
            return reply

        self.assertEqual(async_to_sync(_go)()['type'], 'ok')

    def test_should_let_the_caller_and_participants_join_the_call_channel(self) -> None:
        async def _go():
            replies = []
            for user in (self.user, self.guest):
                comm = await self._open(user)
                replies.append(await self._ask(comm, type='join', channel=f'call:{self.call.id}'))
                await comm.disconnect()
            return replies

        for reply in async_to_sync(_go)():
            self.assertEqual(reply['type'], 'ok')

    def test_should_answer_not_found_for_a_channel_the_user_may_not_join(self) -> None:
        async def _go():
            comm = await self._open(self.stranger)
            replies = [
                await self._ask(comm, type='join', channel=f'project:{self.project.id}'),
                await self._ask(comm, type='join', channel=f'conv:{self.conversation.id}'),
                await self._ask(comm, type='join', channel=f'call:{self.call.id}'),
                await self._ask(comm, type='join', channel=f'user:{self.user.id}'),
                await self._ask(comm, type='join', channel='project:not-a-uuid'),
                await self._ask(comm, type='join', channel='conv:not-a-uuid'),
                await self._ask(comm, type='join', channel='call:not-a-uuid'),
            ]
            await comm.disconnect()
            return replies

        replies = async_to_sync(_go)()

        for reply in replies:
            self.assertEqual((reply['type'], reply['detail']), ('error', 'not found'))

    def test_should_reject_unknown_types_and_malformed_channels(self) -> None:
        async def _go():
            comm = await self._open(self.user)
            replies = [
                await self._ask(comm, type='shout', channel=f'user:{self.user.id}'),
                await self._ask(comm, type='join', channel='not a channel'),
                await self._ask(comm, type='join', channel='nope:1'),
            ]
            await comm.disconnect()
            return replies

        unknown, malformed, unknown_kind = async_to_sync(_go)()

        self.assertEqual(unknown['detail'], 'unknown type')
        self.assertEqual(malformed['detail'], 'invalid channel')
        self.assertEqual(unknown_kind['detail'], 'invalid channel')

    def test_should_survive_input_of_the_wrong_shape(self) -> None:
        async def _go():
            comm = await self._open(self.user)
            await comm.send_json_to([1, 2])
            not_an_object = await comm.receive_json_from()
            not_a_string = await self._ask(comm, type='join', channel=123)
            still_open = await self._ask(comm, type='join', channel=f'project:{self.project.id}')
            await comm.disconnect()
            return not_an_object, not_a_string, still_open

        not_an_object, not_a_string, still_open = async_to_sync(_go)()

        self.assertEqual(not_an_object['detail'], 'unknown type')
        self.assertEqual(not_a_string['detail'], 'invalid channel')
        self.assertEqual(still_open['type'], 'ok')

    def test_should_deliver_a_sent_message_to_everyone_joined(self) -> None:
        channel = f'conv:{self.conversation.id}'

        async def _go():
            first = await self._open(self.user)
            second = await self._open(self.user)
            await self._ask(first, type='join', channel=channel)
            await self._ask(second, type='join', channel=channel)
            await first.send_json_to({'type': 'send', 'channel': channel, 'event': 'conversation', 'data': {'n': 1}})
            received = await second.receive_json_from()
            await first.disconnect()
            await second.disconnect()
            return received

        received = async_to_sync(_go)()

        self.assertEqual(received, {
            'type': 'message', 'channel': channel, 'event': 'conversation',
            'data': {'n': 1}, 'sender': self.user.id,
        })

    def test_should_refuse_a_send_without_a_known_event(self) -> None:
        channel = f'conv:{self.conversation.id}'

        async def _go():
            comm = await self._open(self.user)
            await self._ask(comm, type='join', channel=channel)
            replies = [
                await self._ask(comm, type='send', channel=channel),
                await self._ask(comm, type='send', channel=channel, event='gossip'),
            ]
            await comm.disconnect()
            return replies

        for reply in async_to_sync(_go)():
            self.assertEqual(reply['detail'], 'invalid event')

    def test_should_refuse_to_send_to_a_channel_not_joined(self) -> None:
        async def _go():
            comm = await self._open(self.user)
            reply = await self._ask(comm, type='send', channel=f'conv:{self.conversation.id}', event='conversation')
            await comm.disconnect()
            return reply

        reply = async_to_sync(_go)()

        self.assertEqual(reply['detail'], 'not joined')

    def test_should_refuse_client_sends_on_server_only_channels(self) -> None:
        async def _go():
            comm = await self._open(self.user)
            await self._ask(comm, type='join', channel=f'project:{self.project.id}')
            replies = [
                await self._ask(comm, type='send', channel=f'project:{self.project.id}', event='task_work'),
                await self._ask(comm, type='send', channel=f'user:{self.user.id}', event='conversation'),
            ]
            await comm.disconnect()
            return replies

        for reply in async_to_sync(_go)():
            self.assertEqual(reply['detail'], 'sending not allowed')

    def test_should_stop_delivering_after_leave(self) -> None:
        channel = Channel.parse(f'user:{self.user.id}')

        async def _go():
            comm = await self._open(self.user)
            await self._ask(comm, type='join', channel=channel.name)
            await self._ask(comm, type='leave', channel=channel.name)
            await ChannelPublisher.apublish(channel, EventType.CONVERSATION)
            nothing = await comm.receive_nothing(timeout=0.2)
            await comm.disconnect()
            return nothing

        self.assertTrue(async_to_sync(_go)())

    def test_should_push_server_published_messages_without_a_sender(self) -> None:
        channel = Channel.parse(f'project:{self.project.id}')

        async def _go():
            comm = await self._open(self.user)
            await self._ask(comm, type='join', channel=channel.name)
            await ChannelPublisher.apublish(channel, EventType.TASK_WORK, {'id': task_id})
            received = await comm.receive_json_from()
            await comm.disconnect()
            return received

        task_id = uuid.uuid4()
        received = async_to_sync(_go)()

        self.assertEqual(received['event'], 'task_work')
        self.assertEqual(received['data'], {'id': str(task_id)})
        self.assertIsNone(received['sender'])
