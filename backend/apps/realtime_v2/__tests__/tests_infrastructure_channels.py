"""The channels Infrastructures pushes on: a workspace's servers to who may manage them, a deploy's logs to its project's
members, and its runtime logs followed on its server only while somebody is joined."""

from __future__ import annotations

from unittest import mock

from asgiref.sync import async_to_sync
from channels.testing import WebsocketCommunicator
from django.test import TransactionTestCase, override_settings
from rest_framework_simplejwt.tokens import AccessToken

from apps.deployments.models import Deployment
from apps.deployments.services import Environments
from apps.previews.__tests__._factories import seed_starter_project
from apps.realtime_v2.consumer import ChannelConsumer
from apps.sprints.__tests__.factories import make_user

KEEP = 'apps.deployments.services.runtime_logs.RuntimeLogs.keep_following'


@override_settings(CHANNEL_LAYERS={'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}})
class InfrastructureChannelTests(TransactionTestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.owner = self.project.user
        self.stranger = make_user(email='stranger@x.io')
        environment = Environments.staging(self.project)
        self.deployment = Deployment.objects.create(environment=environment, name=environment.label, compose_file='compose.yml')

    @staticmethod
    async def _open(user):
        comm = WebsocketCommunicator(ChannelConsumer.as_asgi(), f'/ws/v2/?token={AccessToken.for_user(user)}')
        connected, _ = await comm.connect()
        assert connected
        await comm.receive_json_from()
        return comm

    @staticmethod
    async def _ask(comm, **request):
        await comm.send_json_to(request)
        return await comm.receive_json_from()

    def test_should_let_only_who_manages_the_workspaces_machines_and_the_projects_members_join(self) -> None:
        channels = (f'workspace:{self.project.organization_id}', f'deploy:{self.deployment.pk}', f'runtime:{self.deployment.pk}')

        async def _go(user):
            comm = await self._open(user)
            replies = [(await self._ask(comm, type='join', channel=channel))['type'] for channel in channels]
            await comm.disconnect()
            return replies

        with mock.patch(KEEP):
            self.assertEqual(async_to_sync(_go)(self.owner), ['ok', 'ok', 'ok'])
            self.assertEqual(async_to_sync(_go)(self.stranger), ['error', 'error', 'error'])

    def test_should_keep_the_server_following_only_while_somebody_watches_the_runtime_logs(self) -> None:
        async def _go():
            comm = await self._open(self.owner)
            await self._ask(comm, type='join', channel=f'deploy:{self.deployment.pk}')
            await self._ask(comm, type='join', channel=f'runtime:{self.deployment.pk}')
            await self._ask(comm, type='join', channel=f'runtime:{self.deployment.pk}')
            await comm.receive_nothing(0.2)
            await self._ask(comm, type='leave', channel=f'runtime:{self.deployment.pk}')
            await comm.disconnect()

        with mock.patch(KEEP) as keep:
            async_to_sync(_go)()

        keep.assert_called_once_with(str(self.deployment.pk))
