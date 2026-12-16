"""The Firebase Admin SDK starts from a service account saved in the setup
wizard, and starts again when a different one is saved."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase, override_settings

from apps.users.services import firebase_service
from apps.users.services.firebase_service import FirebaseAuthService

ACCOUNT_ONE = '{"type": "service_account", "project_id": "one"}'
ACCOUNT_TWO = '{"type": "service_account", "project_id": "two"}'


@override_settings(GOOGLE_APPLICATION_CREDENTIALS='')
class FirebaseSavedAccountTests(SimpleTestCase):
    def setUp(self) -> None:
        started = mock.patch.object(firebase_service, '_started_with', None)
        started.start()
        self.addCleanup(started.stop)
        self.apps: dict = {}
        self.admin = mock.patch.multiple(
            firebase_service.firebase_admin,
            _apps=self.apps,
            initialize_app=mock.DEFAULT,
            delete_app=mock.DEFAULT,
            get_app=mock.DEFAULT,
        ).start()
        self.admin['initialize_app'].side_effect = lambda credential: self.apps.setdefault('[DEFAULT]', credential)
        self.admin['delete_app'].side_effect = lambda app: self.apps.clear()
        self.addCleanup(mock.patch.stopall)
        self.certificate = mock.patch.object(firebase_service.credentials, 'Certificate').start()

    def _start_with(self, saved: str) -> None:
        with mock.patch.object(firebase_service.InstanceValues, 'get', return_value=saved):
            FirebaseAuthService._ensure_initialized()

    def test_should_start_from_the_saved_account(self) -> None:
        self._start_with(ACCOUNT_ONE)
        self.certificate.assert_called_once_with({'type': 'service_account', 'project_id': 'one'})
        self.assertEqual(self.admin['initialize_app'].call_count, 1)

    def test_should_not_start_again_for_the_same_account(self) -> None:
        self._start_with(ACCOUNT_ONE)
        self._start_with(ACCOUNT_ONE)
        self.assertEqual(self.admin['initialize_app'].call_count, 1)

    def test_should_start_again_when_a_new_account_is_saved(self) -> None:
        self._start_with(ACCOUNT_ONE)
        self._start_with(ACCOUNT_TWO)
        self.assertEqual(self.admin['initialize_app'].call_count, 2)
        self.admin['delete_app'].assert_called_once()
