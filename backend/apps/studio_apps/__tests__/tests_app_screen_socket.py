"""A dev install's screen keeping a websocket to its dev server: relayed through the CLI's connection, both ways."""

from __future__ import annotations

from asgiref.sync import async_to_sync
from channels.db import database_sync_to_async
from channels.routing import URLRouter
from channels.testing import WebsocketCommunicator
from django.test import TransactionTestCase, override_settings

from apps.organizations.__tests__.factories import make_manager, make_user, make_workspace
from apps.organizations.enums import ManagerRole, OrganizationKind
from apps.studio_apps.__tests__._bundles import manifest
from apps.studio_apps.models import AppInstallation
from apps.studio_apps.routing import websocket_urlpatterns
from apps.studio_apps.services.developer_keys import DeveloperKeys

ROUTER = URLRouter(websocket_urlpatterns)


@override_settings(APPS_DOMAIN='apps.test')
class AppScreenSocketTests(TransactionTestCase):
    def setUp(self) -> None:
        workspace = make_workspace(OrganizationKind.TEAM)
        admin = make_user('admin@example.com')
        make_manager(workspace, user=admin, role=ManagerRole.ADMIN)
        _, self.key = DeveloperKeys().issue(user=admin, organization=workspace, name='ada-laptop')

    async def _cli(self) -> tuple[WebsocketCommunicator, AppInstallation]:
        cli = WebsocketCommunicator(ROUTER, '/ws/apps/dev/')
        await cli.connect()
        hello = {'type': 'hello', 'key': self.key, 'manifest': manifest(), 'files': ['ui/index.html'], 'skills': {}}
        await cli.send_json_to(hello)
        ready = await cli.receive_json_from(timeout=5)
        installation = await database_sync_to_async(AppInstallation.objects.select_related('app', 'version').get)(
            pk=ready['installation']
        )
        self.assertEqual(ready['screens'], f'https://{installation.app.origin_label}.apps.test/1.0.0/')
        return cli, installation

    @staticmethod
    def _frame(installation: AppInstallation, label: str = '') -> WebsocketCommunicator:
        host = f'{label or installation.app.origin_label}.apps.test'
        return WebsocketCommunicator(
            ROUTER,
            f'/{installation.version.version}/__vite_hmr?token=x',
            headers=[(b'host', host.encode())],
            subprotocols=['vite-hmr'],
        )

    def test_should_relay_a_frames_socket_through_the_cli_both_ways(self) -> None:
        async_to_sync(self._relayed)()

    async def _relayed(self) -> None:
        cli, installation = await self._cli()
        frame = self._frame(installation)
        self.assertEqual(await frame.connect(), (True, 'vite-hmr'))

        opened = await cli.receive_json_from(timeout=5)
        self.assertEqual(
            (opened['type'], opened['path'], opened['protocol']),
            ('socket-open', 'ui/__vite_hmr?token=x', 'vite-hmr'),
        )
        await cli.send_json_to({'type': 'socket', 'id': opened['id'], 'data': '{"type":"connected"}'})
        self.assertEqual(await frame.receive_from(timeout=5), '{"type":"connected"}')
        await frame.send_to(text_data='ping')
        self.assertEqual(await cli.receive_json_from(timeout=5), {'type': 'socket', 'id': opened['id'], 'data': 'ping'})

        await cli.send_json_to({'type': 'socket-close', 'id': opened['id']})
        self.assertEqual((await frame.receive_output(timeout=5))['type'], 'websocket.close')
        await cli.disconnect()

    def test_should_tell_the_cli_when_the_frame_goes_and_close_frames_when_the_cli_goes(self) -> None:
        async_to_sync(self._closed_both_ways)()

    async def _closed_both_ways(self) -> None:
        cli, installation = await self._cli()
        first, second = self._frame(installation), self._frame(installation)
        await first.connect()
        gone = (await cli.receive_json_from(timeout=5))['id']
        await first.disconnect()
        self.assertEqual(await cli.receive_json_from(timeout=5), {'type': 'socket-close', 'id': gone})

        await second.connect()
        await cli.receive_json_from(timeout=5)
        await cli.disconnect()
        self.assertEqual((await second.receive_output(timeout=5))['type'], 'websocket.close')

    def test_should_refuse_a_socket_on_any_origin_but_a_running_dev_installs(self) -> None:
        async_to_sync(self._refused)()

    async def _refused(self) -> None:
        cli, installation = await self._cli()
        connected, _ = await self._frame(installation, label='nobody').connect()
        self.assertFalse(connected)
        await cli.disconnect()
