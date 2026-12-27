"""Dev installs: `blacksmith-apps dev` runs an app from the developer's machine in their workspace, next to any
uploaded version, granted all it asks for; Studio reaches it down the CLI's websocket while it is connected."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.utils import timezone
from rest_framework.test import APIClient

from apps.organizations.__tests__.factories import make_user
from apps.studio_apps.__tests__._app_upload_test_case import AppUploadTestCase
from apps.studio_apps.__tests__._bundles import PERMISSIONS, bundle_zip, manifest
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import App, AppBackend, AppInstallation, BackendState, InstallationStatus
from apps.studio_apps.proxying import (
    AppServerUnreached,
    BackendLinks,
    BackendRequest,
    HttpBackendLink,
    TunnelBackendLink,
)
from apps.studio_apps.services.app_backend_runner import AppBackendRunner
from apps.studio_apps.services.app_dev_installs import AppDevInstalls
from apps.studio_apps.services.developer_keys import DeveloperKeys
from apps.studio_apps.tunnel import DevLease

FILES = ['ui/index.html', 'ui/app.js']


class AppDevInstallTests(AppUploadTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.key, self.shown = DeveloperKeys().issue(user=self.admin, organization=self.workspace, name='ada-laptop')

    def _connect(self, channel: str = 'cli-1', **over):
        return AppDevInstalls().connect(self.key, channel, manifest(permissions=PERMISSIONS, **over), FILES, {})

    def test_should_install_the_app_next_to_its_uploaded_version_granted_all_it_asks_for(self) -> None:
        self._publish(bundle_zip(manifest(permissions=PERMISSIONS)))

        connection = self._connect()

        dev = connection.installation
        self.assertEqual(dev.app.developer, self.admin)
        self.assertTrue(dev.app.key.startswith('acme.roadmap.dev-'))
        self.assertEqual(dev.granted, ['artifacts:change', 'tickets:read'])
        self.assertEqual(dev.status, InstallationStatus.ACTIVE)
        backend = AppBackend.objects.get(installation=dev)
        self.assertEqual((backend.state, backend.endpoint), (BackendState.RUNNING, 'cli-1'))
        self.assertTrue(backend.answers_to(AppBackend.split(connection.token)[1]))
        uploaded = AppInstallation.objects.get(app__key='acme.roadmap')
        self.assertEqual(uploaded.granted, ['tickets:read'])

    def test_should_change_its_one_version_in_place_and_hand_over_from_an_older_connection(self) -> None:
        first = self._connect('cli-1')

        second = self._connect('cli-2', version='1.1.0', name='Roadmap next')

        self.assertEqual(second.installation.pk, first.installation.pk)
        self.assertEqual(second.replaced, 'cli-1')
        version = second.installation.app.versions.get()
        self.assertEqual((version.version, version.manifest['name']), ('1.1.0', 'Roadmap next'))
        self.assertEqual(AppBackend.objects.get(installation=second.installation).endpoint, 'cli-2')

    def test_should_stay_suspended_when_its_cli_connects_again(self) -> None:
        first = self._connect('cli-1').installation
        AppInstallation.objects.filter(pk=first.pk).update(status=InstallationStatus.SUSPENDED)

        again = self._connect('cli-2').installation

        self.assertEqual(again.status, InstallationStatus.SUSPENDED)
        AppInstallation.objects.filter(pk=first.pk).update(status=InstallationStatus.REMOVED, removed_at=timezone.now())
        self.assertEqual(self._connect('cli-3').installation.status, InstallationStatus.ACTIVE)

    def test_should_take_a_tunnel_whose_lease_lapsed_as_gone_and_a_renewed_one_as_live(self) -> None:
        self._connect()
        AppBackend.objects.update(updated_at=timezone.now() - DevLease.HOLDS - timedelta(seconds=1))
        backend = AppBackend.objects.get()

        self.assertFalse(self._development()['is_running'])
        with patch('apps.studio_apps.proxying.tunnel_backend_link.DevTunnel.ask') as ask:
            with self.assertRaises(AppServerUnreached):
                TunnelBackendLink().send(backend, BackendRequest(method='GET', path='hello', timeout=5))
        ask.assert_not_called()
        AppDevInstalls.renewed('cli-1')
        self.assertTrue(self._development()['is_running'])

    def test_should_sweep_one_still_marked_running_whose_tunnel_died_two_weeks_ago(self) -> None:
        self._connect()
        AppBackend.objects.update(updated_at=timezone.now() - timedelta(days=15))

        self.assertEqual(AppDevInstalls().sweep(), 1)

    def test_should_refuse_someone_who_no_longer_manages_the_workspaces_apps(self) -> None:
        self.key.user = make_user('member@example.com')

        with self.assertRaises(AppRefused):
            self._connect()

    def test_should_stop_only_when_the_connection_still_serving_it_goes(self) -> None:
        self._connect('cli-1')
        self._connect('cli-2')

        AppDevInstalls.disconnected('cli-1')
        self.assertEqual(AppBackend.objects.get().state, BackendState.RUNNING)
        AppDevInstalls.disconnected('cli-2')
        self.assertEqual(AppBackend.objects.get().state, BackendState.STOPPED)

    def test_should_sweep_dev_installs_unused_for_two_weeks_and_keep_the_others(self) -> None:
        self._connect()
        AppDevInstalls.disconnected('cli-1')

        self.assertEqual(AppDevInstalls().sweep(), 0)
        AppBackend.objects.update(updated_at=timezone.now() - timedelta(days=15))
        self.assertEqual(AppDevInstalls().sweep(), 1)
        self.assertFalse(App.objects.filter(developer__isnull=False).exists())

    def test_should_be_removed_by_the_cli_with_its_key(self) -> None:
        self._connect()
        cli = APIClient()
        cli.credentials(HTTP_AUTHORIZATION=f'DeveloperKey {self.shown}')

        self.assertEqual(cli.delete('/api/apps/developer/dev-installs/acme.roadmap/').status_code, 204)
        self.assertEqual(cli.delete('/api/apps/developer/dev-installs/acme.roadmap/').status_code, 404)
        self.assertFalse(AppInstallation.objects.filter(app__developer__isnull=False).exists())

    def test_should_reach_a_dev_install_down_the_tunnel_and_an_uploaded_one_over_http(self) -> None:
        self._publish(bundle_zip(manifest()))
        dev = self._connect().installation
        hosted = AppInstallation.objects.get(app__key='acme.roadmap')
        hosted_backend = AppBackend.objects.create(installation=hosted, version=hosted.version)

        self.assertIsInstance(BackendLinks.of(AppBackend.objects.get(installation=dev)), TunnelBackendLink)
        self.assertIsInstance(BackendLinks.of(hosted_backend), HttpBackendLink)

    def test_should_leave_a_dev_installs_backend_to_its_cli(self) -> None:
        dev = self._connect().installation

        self.assertIsNone(AppBackendRunner(engine=object()).bring_up(dev))
        self.assertEqual(AppBackend.objects.get(installation=dev).state, BackendState.RUNNING)

    def test_should_serve_its_screens_from_the_cli_while_it_runs(self) -> None:
        dev = self._connect().installation
        host = {'HTTP_HOST': f'{dev.app.origin_label}.apps.test'}
        answer = {'status': 200, 'content_type': 'text/html', 'body': 'PGgxPkRldjwvaDE+'}

        with patch('apps.studio_apps.proxying.tunnel_backend_link.DevTunnel.ask', return_value=answer) as ask:
            served = self.client.get('/1.0.0/index.html', **host)

        self.assertEqual((served.status_code, served.content), (200, b'<h1>Dev</h1>'))
        self.assertEqual(served['Cache-Control'], 'no-store')
        self.assertEqual(ask.call_args.args[0], 'cli-1')
        self.assertEqual((ask.call_args.args[1]['to'], ask.call_args.args[1]['path']), ('screen', 'ui/index.html'))
        AppDevInstalls.disconnected('cli-1')
        self.assertEqual(self.client.get('/1.0.0/index.html', **host).status_code, 503)

    def test_should_ask_its_dev_server_with_the_frames_query_and_what_it_accepts(self) -> None:
        dev = self._connect().installation
        host = {'HTTP_HOST': f'{dev.app.origin_label}.apps.test'}
        answer = {'status': 200, 'content_type': 'text/css', 'body': ''}

        with patch('apps.studio_apps.proxying.tunnel_backend_link.DevTunnel.ask', return_value=answer) as ask:
            served = self.client.get('/1.0.0/style.css?t=1', HTTP_ACCEPT='text/css', HTTP_COOKIE='a=b', **host)

        asked = ask.call_args.args[1]
        self.assertEqual(asked['path'], 'ui/style.css?t=1')
        self.assertEqual(asked['headers'], {'Accept': 'text/css'})
        self.assertEqual(served['Content-Type'], 'text/css')
        policy = served['Content-Security-Policy']
        self.assertIn(f'wss://{dev.app.origin_label}.apps.test', policy)
        self.assertIn("'unsafe-inline'", policy.split('script-src')[1].split(';')[0])

    def test_should_say_it_is_in_development_and_whether_it_runs(self) -> None:
        self._connect()

        self.assertEqual(
            self._development(),
            {'developer': 'Owner', 'is_running': True, 'in_chat': False, 'chat': None, 'source_app': None},
        )
        AppDevInstalls.disconnected('cli-1')
        self.assertFalse(self._development()['is_running'])

    def _development(self) -> dict:
        listed = self.client.get(f'/api/organizations/{self.workspace.pk}/apps/').data
        return next(row['outside']['development'] for row in listed if row['outside'])

    def test_should_tell_the_apps_projects_when_its_cli_comes_goes_or_its_screens_change(self) -> None:
        project = self._project()
        with patch('apps.studio_apps.services.app_news.RealtimeBus') as bus:
            with self.captureOnCommitCallbacks(execute=True):
                installation = self._connect().installation
            AppDevInstalls.screens_changed(str(installation.pk))
            AppDevInstalls.disconnected('cli-1')

        sent = [(call.args[0], call.args[1], call.kwargs['app']) for call in bus.app.publish.call_args_list]
        key = installation.app.key
        self.assertEqual(
            sent,
            [
                (project.pk, 'apps_changed', key),
                (project.pk, 'screens_changed', key),
                (project.pk, 'apps_changed', key),
            ],
        )
