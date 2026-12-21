"""Whether Studio says an app's uploaded server takes calls it did not sign."""

from __future__ import annotations

from apps.studio_apps.__tests__._app_api_test_case import GRANTED
from apps.studio_apps.__tests__._app_backend_test_case import FILES, SERVER, AppBackendTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest

SIGNED_SERVER = "const header = 'x-studio-signature'; run(header)"


class AppSecurityNoticeTests(AppBackendTestCase):
    def test_should_say_a_server_built_before_signing_is_behind(self) -> None:
        outside = self._outside(self.installation.version.version)

        self.assertFalse(self.installation.version.checks_calls)
        self.assertTrue(outside['is_behind_on_security'])

    def test_should_say_nothing_once_uploaded_with_a_server_that_checks(self) -> None:
        files = {**FILES, 'server/index.js': SIGNED_SERVER}
        answer = self._publish(bundle_zip(manifest(version='1.2.0', permissions=GRANTED, server=SERVER), files))

        self.assertEqual(answer.status_code, 201, answer.content)
        self.assertFalse(answer.data['outside']['is_behind_on_security'])

    def test_should_find_the_check_in_any_server_file(self) -> None:
        files = {**FILES, 'server/chunk-1.js': SIGNED_SERVER}
        answer = self._publish(bundle_zip(manifest(version='1.2.0', permissions=GRANTED, server=SERVER), files))

        self.assertFalse(answer.data['outside']['is_behind_on_security'])

    def test_should_not_count_the_header_on_a_screen(self) -> None:
        files = {**FILES, 'ui/index.html': SIGNED_SERVER}
        answer = self._publish(bundle_zip(manifest(version='1.2.0', permissions=GRANTED, server=SERVER), files))

        self.assertTrue(answer.data['outside']['is_behind_on_security'])

    def test_should_say_nothing_for_an_app_without_a_server(self) -> None:
        answer = self._publish(bundle_zip(manifest(version='1.2.0', permissions=GRANTED), {'ui/index.html': 'hi'}))

        self.assertFalse(answer.data['outside']['is_behind_on_security'])

    def _outside(self, version: str) -> dict:
        listed = self.client.get(f'/api/organizations/{self.workspace.pk}/apps/').data
        return next(row['outside'] for row in listed if row['outside'] and row['outside']['version'] == version)
