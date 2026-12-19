"""`AppBackendTestCase` — the API test case's app, published again as 1.1.0 with a backend, and its backend started
on a fake launcher."""

from __future__ import annotations

from rest_framework.test import APIClient

from apps.studio_apps.__tests__._app_api_test_case import GRANTED, AppApiTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.__tests__._fake_launcher import FakeLauncher
from apps.studio_apps.models import AppInstallation
from apps.studio_apps.services.app_backend_runner import AppBackendRunner

SERVER = {'runtime': 'node22', 'entry': 'server/index.js'}
FILES = {'ui/index.html': '<h1>Roadmap</h1>', 'server/index.js': 'console.log(1)'}


class AppBackendTestCase(AppApiTestCase):
    def setUp(self) -> None:
        super().setUp()
        self._publish(bundle_zip(manifest(version='1.1.0', permissions=GRANTED, server=SERVER), FILES))
        self.installation = AppInstallation.objects.select_related('version').get(app__key='acme.roadmap')
        self.launcher = FakeLauncher()
        self.runner = AppBackendRunner(self.launcher)

    def _backend_client(self, token: str | None = None) -> APIClient:
        """A client calling as the started backend's container, or with `token`."""
        if token is None:
            self.runner.bring_up(self.installation)
            token = self.launcher.created[-1].sidecar_token
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f'AppBackend {token}')
        return client
