"""The apps' egress proxy asking Studio about a backend: whether it is a running app's, by its secret, and whether its
manifest lists a host it asks to reach."""

from __future__ import annotations

from unittest import mock

from django.test import override_settings
from rest_framework.test import APIClient

from apps.studio_apps.__tests__._app_backend_test_case import AppBackendTestCase
from apps.studio_apps.models import AppBackend, InstallationStatus
from apps.studio_apps.services.app_installation_service import AppInstallationService

KEY = 'egress-key'


@override_settings(APP_EGRESS_KEY=KEY)
class AppEgressCheckTests(AppBackendTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.runner.bring_up(self.installation)
        self.backend_id, self.secret = AppBackend.split(self.launcher.created[-1].sidecar_token)
        no_bucket = mock.patch('apps.uploads.services.bucket.Bucket.configured', return_value=False)
        no_bucket.start()
        self.addCleanup(no_bucket.stop)

    def _ask(self, key: str = KEY, **asked):
        return APIClient().post('/api/apps/egress/check/', asked, HTTP_X_EGRESS_KEY=key)

    def test_should_sign_in_a_running_backend_by_its_secret(self) -> None:
        signed_in = self._ask(backend=self.backend_id, secret=self.secret)
        refused = self._ask(backend=self.backend_id, secret='not-it')

        self.assertEqual((signed_in.status_code, refused.status_code), (204, 403))

    def test_should_let_it_reach_only_the_hosts_its_manifest_lists(self) -> None:
        listed = self._ask(backend=self.backend_id, host='api.acme.dev')
        unlisted = self._ask(backend=self.backend_id, host='evil.example.com')

        self.assertEqual((listed.status_code, unlisted.status_code), (204, 403))

    def test_should_let_it_reach_studios_bucket_for_its_files(self) -> None:
        with (
            mock.patch('apps.uploads.services.bucket.Bucket.configured', return_value=True),
            mock.patch('apps.uploads.services.bucket.Bucket.hosts', return_value=frozenset({'bucket.studio.dev'})),
        ):
            bucket = self._ask(backend=self.backend_id, host='bucket.studio.dev')

        self.assertEqual(bucket.status_code, 204)

    def test_should_refuse_a_suspended_apps_backend(self) -> None:
        AppInstallationService().set_status(self.installation, InstallationStatus.SUSPENDED, by=None)

        self.assertEqual(self._ask(backend=self.backend_id, host='api.acme.dev').status_code, 403)

    def test_should_refuse_an_id_that_is_no_backends(self) -> None:
        self.assertEqual(self._ask(backend='not-hex', host='api.acme.dev').status_code, 403)

    def test_should_answer_only_the_proxy_with_its_key(self) -> None:
        self.assertEqual(self._ask(key='wrong', backend=self.backend_id, host='api.acme.dev').status_code, 403)
        with override_settings(APP_EGRESS_KEY=''):
            self.assertEqual(self._ask(key='', backend=self.backend_id, host='api.acme.dev').status_code, 403)

    def test_should_ask_with_a_secret_or_a_host(self) -> None:
        self.assertEqual(self._ask(backend=self.backend_id).status_code, 400)
