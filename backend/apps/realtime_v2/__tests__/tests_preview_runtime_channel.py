"""A running preview's logs and services channel: open to its project's members, and followed on the host only while
somebody is joined."""

from __future__ import annotations

from unittest import mock

from asgiref.sync import async_to_sync
from channels.testing import WebsocketCommunicator
from django.test import TransactionTestCase, override_settings
from rest_framework_simplejwt.tokens import AccessToken

from apps.previews.__tests__._factories import seed_starter_project
from apps.realtime_v2.consumer import ChannelConsumer
from apps.sprints.__tests__.factories import make_user

RUN = 'apps.previews.services.environments.preview_follow.PreviewFollow.run'


@override_settings(CHANNEL_LAYERS={'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}})
class PreviewRuntimeChannelTests(TransactionTestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.channel = f'preview_runtime:{self.project.pk}'

    @staticmethod
    async def _open(user):
        comm = WebsocketCommunicator(ChannelConsumer.as_asgi(), f'/ws/v2/?token={AccessToken.for_user(user)}')
        connected, _ = await comm.connect()
        assert connected
        await comm.receive_json_from()
        return comm

    def _join(self, user) -> str:
        async def _go():
            comm = await self._open(user)
            await comm.send_json_to({'type': 'join', 'channel': self.channel})
            reply = (await comm.receive_json_from())['type']
            await comm.receive_nothing(0.2)
            await comm.disconnect()
            return reply

        return async_to_sync(_go)()

    def test_should_let_only_the_projects_members_join(self) -> None:
        with mock.patch(RUN):
            self.assertEqual(self._join(self.project.user), 'ok')
            self.assertEqual(self._join(make_user(email='stranger@x.io')), 'error')

    def test_should_follow_the_preview_while_somebody_is_joined(self) -> None:
        with mock.patch(RUN) as run:
            self._join(self.project.user)

        self.assertEqual(run.call_args.args[0], str(self.project.pk))
