"""A server whose Firebase sign-in is not set up says so plainly; what went wrong, with its paths, goes to the log."""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APITestCase

from apps.users.services.firebase_service import FirebaseAuthService
from apps.users.services.firebase_setup_error import FirebaseSetupError

SETUP_PROBLEM = 'Failed to load Firebase service-account JSON at /srv/secrets/firebase.json: bad key'


class FirebaseSetupTests(APITestCase):
    def test_should_say_sign_in_is_not_set_up_without_the_servers_paths(self) -> None:
        with (
            mock.patch.object(FirebaseAuthService, 'verify_id_token', side_effect=FirebaseSetupError(SETUP_PROBLEM)),
            self.assertLogs('apps.users.views.firebase', 'ERROR') as logged,
        ):
            answer = self.client.post('/api/auth/firebase/', {'firebase_token': 'token'}, format='json')

        self.assertEqual((answer.status_code, answer.data['detail']), (503, FirebaseSetupError.DETAIL))
        self.assertIn('/srv/secrets/firebase.json', '\n'.join(logged.output))
