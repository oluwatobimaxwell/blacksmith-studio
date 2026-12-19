"""The connection `blacksmith-apps dev` keeps open: a hello with its key and manifest, `ready` back, then Studio's
requests passed to the CLI and its answers back, until it goes."""

from __future__ import annotations

import asyncio

from asgiref.sync import async_to_sync
from channels.db import database_sync_to_async
from channels.testing import WebsocketCommunicator
from django.test import TransactionTestCase

from apps.organizations.__tests__.factories import make_manager, make_user, make_workspace
from apps.organizations.enums import ManagerRole, OrganizationKind
from apps.studio_apps.__tests__._bundles import manifest
from apps.studio_apps.consumers import AppDevConsumer
from apps.studio_apps.models import AppBackend, BackendState
from apps.studio_apps.services.developer_keys import DeveloperKeys
from apps.studio_apps.tunnel import DevTunnel


class AppDevConsumerTests(TransactionTestCase):
    def setUp(self) -> None:
        workspace = make_workspace(OrganizationKind.TEAM)
        admin = make_user('admin@example.com')
        make_manager(workspace, user=admin, role=ManagerRole.ADMIN)
        _, self.shown = DeveloperKeys().issue(user=admin, organization=workspace, name='ada-laptop')

    def _hello(self, key: str) -> dict:
        return {'type': 'hello', 'key': key, 'manifest': manifest(), 'files': ['ui/index.html'], 'skills': {}}

    def test_should_get_ready_then_pass_studios_requests_to_the_cli_and_its_answers_back(self) -> None:
        async_to_sync(self._ready_then_answered)()
        self.assertEqual(AppBackend.objects.get().state, BackendState.STOPPED)

    async def _ready_then_answered(self) -> None:
        cli = WebsocketCommunicator(AppDevConsumer.as_asgi(), '/ws/apps/dev/')
        await cli.connect()
        await cli.send_json_to(self._hello(self.shown))
        ready = await cli.receive_json_from(timeout=5)
        self.assertEqual(ready['type'], 'ready')
        self.assertTrue(ready['app'].startswith('acme.roadmap.dev-'))
        self.assertTrue(ready['token'])
        backend = await database_sync_to_async(AppBackend.objects.get)()
        self.assertEqual(backend.state, BackendState.RUNNING)

        asked = asyncio.ensure_future(DevTunnel()._ask(backend.endpoint, {'to': 'server', 'path': 'hello'}, 5))
        request = await cli.receive_json_from(timeout=5)
        self.assertEqual((request['type'], request['to'], request['path']), ('request', 'server', 'hello'))
        await cli.send_json_to({'type': 'answer', 'id': request['id'], 'status': 200, 'body': 'aGk='})
        answer = await asked
        self.assertEqual((answer['status'], answer['body']), (200, 'aGk='))
        await cli.disconnect()

    def test_should_refuse_a_cli_that_is_signed_out(self) -> None:
        async_to_sync(self._refused)()

    async def _refused(self) -> None:
        cli = WebsocketCommunicator(AppDevConsumer.as_asgi(), '/ws/apps/dev/')
        await cli.connect()
        await cli.send_json_to(self._hello('bsk_nope.nope'))
        refused = await cli.receive_json_from(timeout=5)
        self.assertEqual(refused['type'], 'refused')
        self.assertIn('signed out', refused['detail'])
        closed = await cli.receive_output(timeout=5)
        self.assertEqual(closed, {'type': 'websocket.close', 'code': AppDevConsumer.REFUSED})
