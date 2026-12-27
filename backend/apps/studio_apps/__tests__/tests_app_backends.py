"""An app's hosted backend: declared in its manifest, run in a container of its own per installation, started with
a secret it fetches its code by, and reached by its screens only through Studio."""

from __future__ import annotations

from unittest import mock

from django.test import override_settings
from rest_framework.test import APIClient

from apps.studio_apps.__tests__._app_api_test_case import GRANTED, AppApiTestCase
from apps.studio_apps.__tests__._app_backend_test_case import FILES, SERVER, AppBackendTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.__tests__._fake_launcher import FakeLauncher
from apps.studio_apps.models import AppBackend, AppInstallation, BackendState, InstallationStatus
from apps.studio_apps.proxying import AppServerAnswer
from apps.studio_apps.services.app_backend_reconciler import AppBackendReconciler
from apps.studio_apps.services.app_backend_runner import AppBackendRunner
from apps.studio_apps.services.app_installation_service import AppInstallationService
from apps.studio_apps.tasks import bring_up_backend, reconcile_backends


class ServerManifestTests(AppApiTestCase):
    def test_should_refuse_a_runtime_studio_does_not_run(self) -> None:
        response = self._publish(bundle_zip(manifest(version='1.1.0', server={**SERVER, 'runtime': 'php'}), FILES))

        self.assertEqual(response.status_code, 400)
        self.assertIn('must be one Studio runs: node22', str(response.data))

    def test_should_refuse_an_entry_outside_server_or_missing(self) -> None:
        outside = self._publish(
            bundle_zip(manifest(version='1.1.0', server={**SERVER, 'entry': 'ui/index.html'}), FILES)
        )
        missing = self._publish(bundle_zip(manifest(version='1.1.0', server=SERVER)))

        self.assertIn('must be a file under server/', str(outside.data))
        self.assertIn('server/index.js, is not in the bundle', str(missing.data))


class AppBackendRunnerTests(AppBackendTestCase):
    def test_should_start_one_backend_on_the_installations_version(self) -> None:
        backend = self.runner.bring_up(self.installation)

        spec = self.launcher.created[0]
        self.assertEqual(
            (backend.state, backend.version, backend.endpoint),
            (BackendState.RUNNING, self.installation.version, f'http://bsx-{backend.ref}:8766'),
        )
        self.assertEqual(dict(spec.labels)['blacksmith.sandbox.role'], 'app-server')
        backend_id, secret = AppBackend.split(spec.sidecar_token)
        self.assertEqual(backend_id, backend.pk.hex)
        self.assertTrue(backend.answers_to(secret))

    def test_should_leave_a_running_backend_alone(self) -> None:
        self.runner.bring_up(self.installation)

        self.runner.bring_up(self.installation)

        self.assertEqual((len(self.launcher.created), self.launcher.removed), (1, []))

    def test_should_start_it_again_when_its_container_is_gone(self) -> None:
        self.runner.bring_up(self.installation)
        self.launcher.standing = []

        self.runner.bring_up(self.installation)

        self.assertEqual((len(self.launcher.created), self.launcher.removed), (2, ['c1']))

    def test_should_stop_it_when_the_app_is_suspended(self) -> None:
        backend = self.runner.bring_up(self.installation)
        self.installation.status = InstallationStatus.SUSPENDED

        self.assertIsNone(self.runner.bring_up(self.installation))

        backend.refresh_from_db()
        self.assertEqual(
            (backend.state, backend.secret_hash, self.launcher.removed), (BackendState.STOPPED, '', ['c1'])
        )

    def test_should_say_it_failed_when_the_launcher_cannot_start_it(self) -> None:
        backend = AppBackendRunner(FakeLauncher(fails=True)).bring_up(self.installation)

        self.assertEqual(backend.state, BackendState.FAILED)
        self.assertIn('could not be started', backend.message)

    def test_should_start_none_for_an_app_without_a_server(self) -> None:
        self._publish(bundle_zip(manifest(version='1.2.0', permissions=GRANTED)))
        installation = AppInstallation.objects.select_related('version').get(pk=self.installation.pk)

        self.assertIsNone(self.runner.bring_up(installation))
        self.assertEqual(self.launcher.created, [])

    def test_should_ask_for_it_to_be_brought_up_when_suspended(self) -> None:
        with (
            mock.patch('apps.studio_apps.tasks.bring_up_backend.delay') as delay,
            self.captureOnCommitCallbacks(execute=True),
        ):
            AppInstallationService().set_status(self.installation, InstallationStatus.SUSPENDED, by=None)

        delay.assert_called_once_with(installation_id=str(self.installation.pk))


class AppBackendReconcilerTests(AppBackendTestCase):
    def test_should_start_missing_backends_and_stop_suspended_ones(self) -> None:
        AppBackendReconciler(self.runner).run()
        AppInstallation.objects.filter(pk=self.installation.pk).update(status=InstallationStatus.SUSPENDED)

        counts = AppBackendReconciler(self.runner).run()

        self.assertEqual(counts, {'running': 0, 'stopped': 1, 'failed': 0})
        self.assertEqual(AppBackend.objects.get().state, BackendState.STOPPED)


class AppBackendBootTests(AppBackendTestCase):
    def test_should_give_its_container_a_link_to_its_code_and_its_entry(self) -> None:
        self.runner.bring_up(self.installation)

        response = self._boot(self.launcher.created[0].sidecar_token)

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.data['entry'], 'server/index.js')
        self.assertIn(self.installation.version.bundle_key, response.data['bundle_url'])

    def test_should_give_its_container_the_key_studio_signs_its_calls_with(self) -> None:
        backend = self.runner.bring_up(self.installation)

        response = self._boot(self.launcher.created[0].sidecar_token)

        self.assertEqual(response.data['call_key'], backend.call_key)

    def test_should_change_the_key_when_the_backend_starts_again(self) -> None:
        backend = self.runner.bring_up(self.installation)
        before = backend.call_key

        backend.new_token()

        self.assertNotEqual(backend.call_key, before)

    def test_should_refuse_a_secret_it_was_not_started_with(self) -> None:
        backend = self.runner.bring_up(self.installation)

        self.assertEqual(self._boot(f'{backend.pk.hex}-wrong').status_code, 401)
        self.assertEqual(self._boot('not_an_id-wrong').status_code, 401)

    def test_should_refuse_once_the_app_is_suspended(self) -> None:
        self.runner.bring_up(self.installation)
        AppInstallation.objects.filter(pk=self.installation.pk).update(status=InstallationStatus.SUSPENDED)

        self.assertEqual(self._boot(self.launcher.created[0].sidecar_token).status_code, 401)

    def _boot(self, token: str):
        return self._backend_client(token).get('/api/apps/backend/boot/')


class AppServerTests(AppBackendTestCase):
    def test_should_say_the_backend_is_not_running_yet(self) -> None:
        response = self._api('get', 'server/plan', self._token())

        self.assertEqual(response.status_code, 503)
        self.assertIn('not running yet', response.data['detail'])

    def test_should_pass_the_call_on_as_the_person_with_their_token(self) -> None:
        self.runner.bring_up(self.installation)
        token = self._token()
        answer = AppServerAnswer(status=201, content_type='application/json', body=b'{"saved": true}')

        with mock.patch(
            'apps.studio_apps.services.app_server_proxy.AppServerProxy.forward', return_value=answer
        ) as forward:
            response = self._api('post', 'server/plans?draft=1', token, {'name': 'Q1'})

        self.assertEqual((response.status_code, response.content), (201, b'{"saved": true}'))
        backend, caller = forward.call_args.args
        self.assertEqual(
            (backend.installation_id, caller.user, caller.token), (self.installation.pk, self.member, token)
        )
        self.assertEqual(
            (forward.call_args.kwargs['method'], forward.call_args.kwargs['path'], forward.call_args.kwargs['query']),
            ('POST', 'plans', 'draft=1'),
        )

    def test_should_take_no_session_only_an_app_token(self) -> None:
        client = APIClient()
        client.force_authenticate(self.member)

        self.assertIn(client.get('/api/apps/2026-12/server/plan').status_code, (401, 403))


class AppBackendSwitchTests(AppBackendTestCase):
    def test_should_start_no_backend_where_app_backends_are_switched_off(self) -> None:
        with (
            mock.patch.dict('os.environ', {'AGENT_LAUNCHER_URL': 'http://launcher'}),
            override_settings(APP_BACKENDS_ENABLED=False),
        ):
            started = bring_up_backend(installation_id=str(self.installation.pk))
            reconciled = reconcile_backends()

        self.assertEqual(started, {'ok': False, 'reason': 'no launcher'})
        self.assertEqual(reconciled, {'ok': True, 'reason': 'no launcher'})
        self.assertFalse(AppBackend.objects.filter(installation=self.installation).exists())
