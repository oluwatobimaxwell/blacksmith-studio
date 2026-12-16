"""The application socket: one connection, many subscriptions.

The permission boundary is the point of these. A stream you may not
read must answer the same as one that does not exist, and a
subscription must actually stop when you leave it — a group left
joined outlives the reader's right to be in it.
"""

from __future__ import annotations

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from channels.testing import WebsocketCommunicator
from django.test import TransactionTestCase, override_settings
from rest_framework_simplejwt.tokens import AccessToken

from apps.projects.events import JobLogAppended
from apps.realtime.bus import MESSAGE_TYPE
from apps.realtime.consumers import AppConsumer
from apps.sprints.__tests__.factories import make_project, make_user

CHANNEL_OVERRIDE = override_settings(
    CHANNEL_LAYERS={
        'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'},
    },
)


@CHANNEL_OVERRIDE
class AppConsumerTests(TransactionTestCase):
    def setUp(self) -> None:
        self.user = make_user(email='reader@x.io')
        self.project = make_project(self.user)
        self.stranger = make_user(email='stranger@x.io')

    @staticmethod
    def _token(user) -> str:
        return str(AccessToken.for_user(user))

    async def _open(self, user):
        comm = WebsocketCommunicator(
            AppConsumer.as_asgi(), f'/ws/?token={self._token(user)}',
        )
        connected, _ = await comm.connect()
        assert connected
        await comm.receive_json_from()  # the `ready` frame
        return comm

    def test_should_refuse_a_connection_without_a_token(self) -> None:
        async def _go():
            comm = WebsocketCommunicator(AppConsumer.as_asgi(), '/ws/')
            connected, code = await comm.connect()
            await comm.disconnect()
            return connected, code

        connected, code = async_to_sync(_go)()

        self.assertFalse(connected)
        self.assertEqual(code, 4401)

    def test_should_deliver_events_for_a_subscribed_project(self) -> None:
        project_id = str(self.project.id)
        user = self.user

        async def _go():
            comm = await self._open(user)
            try:
                await comm.send_json_to({
                    'action': 'subscribe', 'request_id': 1,
                    'stream': 'project', 'id': project_id,
                })
                reply = await comm.receive_json_from()

                event = JobLogAppended(
                    project_id=project_id, kind='codebase', line='cloning',
                )
                await get_channel_layer().group_send(
                    event.group,
                    {'type': MESSAGE_TYPE, 'event': event.frame()},
                )
                return reply, await comm.receive_json_from()
            finally:
                await comm.disconnect()

        reply, pushed = async_to_sync(_go)()

        self.assertEqual(reply['response_status'], 200)
        self.assertEqual(reply['request_id'], 1)
        # A push carries no request_id — nobody asked for it.
        self.assertEqual(pushed['type'], 'job.log')
        self.assertNotIn('request_id', pushed)

    def test_should_refuse_a_project_the_reader_is_not_on(self) -> None:
        project_id = str(self.project.id)
        stranger = self.stranger

        async def _go():
            comm = await self._open(stranger)
            try:
                await comm.send_json_to({
                    'action': 'subscribe', 'request_id': 2,
                    'stream': 'project', 'id': project_id,
                })
                return await comm.receive_json_from()
            finally:
                await comm.disconnect()

        reply = async_to_sync(_go)()

        # 404, not 403 — which of "no such project" and "not yours" it
        # is, is not the caller's to learn.
        self.assertEqual(reply['response_status'], 404)

    def test_should_stop_delivering_after_unsubscribe(self) -> None:
        project_id = str(self.project.id)
        user = self.user

        async def _go():
            comm = await self._open(user)
            try:
                for request_id, act in ((1, 'subscribe'), (2, 'unsubscribe')):
                    await comm.send_json_to({
                        'action': act, 'request_id': request_id,
                        'stream': 'project', 'id': project_id,
                    })
                    await comm.receive_json_from()

                event = JobLogAppended(
                    project_id=project_id, kind='codebase', line='cloning',
                )
                await get_channel_layer().group_send(
                    event.group,
                    {'type': MESSAGE_TYPE, 'event': event.frame()},
                )
                return await comm.receive_nothing(timeout=0.4)
            finally:
                await comm.disconnect()

        self.assertTrue(async_to_sync(_go)())

    def test_should_answer_an_unknown_stream(self) -> None:
        user = self.user

        async def _go():
            comm = await self._open(user)
            try:
                await comm.send_json_to({
                    'action': 'subscribe', 'request_id': 3,
                    'stream': 'nonsense', 'id': 'x',
                })
                return await comm.receive_json_from()
            finally:
                await comm.disconnect()

        self.assertEqual(async_to_sync(_go)()['response_status'], 400)

    def test_should_only_ever_allow_your_own_inbox(self) -> None:
        user, stranger = self.user, self.stranger

        async def _go():
            comm = await self._open(user)
            try:
                results = []
                for request_id, target in (
                    (1, user.id), (2, stranger.id),
                ):
                    await comm.send_json_to({
                        'action': 'subscribe', 'request_id': request_id,
                        'stream': 'inbox', 'id': str(target),
                    })
                    results.append(await comm.receive_json_from())
                return results
            finally:
                await comm.disconnect()

        mine, theirs = async_to_sync(_go)()

        self.assertEqual(mine['response_status'], 200)
        self.assertEqual(theirs['response_status'], 404)
