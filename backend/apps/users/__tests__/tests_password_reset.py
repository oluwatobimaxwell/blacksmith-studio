"""On an instance with its own accounts, a forgotten password is reset from a link sent by email. The link works once,
and asking never says whether an account has the email."""

from __future__ import annotations

from unittest import mock
from urllib.parse import parse_qs, urlsplit

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.notifications.enums import NotificationEvent
from apps.notifications.services.dispatcher import NotificationDispatcher

from apps.users.models import CustomUser
from apps.users.services import PasswordResetRefused, SignInRefused

PASSWORD = 'an Old pass-phrase'
NEW_PASSWORD = 'a New pass-phrase'


@override_settings(BILLING_MODE='usage', SIGN_IN_METHOD='password', TEAM_APP_URL='https://studio.acme.dev')
class PasswordResetTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='ada@acme.dev', password=PASSWORD, first_name='Ada')
        dispatch = mock.patch.object(NotificationDispatcher, 'dispatch')
        self.dispatch = dispatch.start()
        self.addCleanup(dispatch.stop)

    def _ask(self, email: str):
        return self.client.post('/api/auth/password-reset/', {'email': email}, format='json')

    def _confirm(self, code: str):
        return self.client.post(
            '/api/auth/password-reset/confirm/',
            {'code': code, 'new_password': NEW_PASSWORD},
            format='json',
        )

    def _sent_link(self) -> str:
        self._ask('ADA@acme.dev')
        sent = self.dispatch.call_args.kwargs
        self.assertEqual((sent['user'], sent['event']), (self.user, NotificationEvent.PASSWORD_RESET))
        return sent['context']['reset_url']

    def test_should_email_a_link_to_the_reset_page(self) -> None:
        link = urlsplit(self._sent_link())
        self.assertEqual(f'{link.scheme}://{link.netloc}{link.path}', 'https://studio.acme.dev/reset-password')

    def test_should_set_the_new_password_from_the_link_once(self) -> None:
        code = parse_qs(urlsplit(self._sent_link()).query)['oobCode'][0]

        self.assertEqual(self._confirm(code).status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(NEW_PASSWORD))
        again = self._confirm(code)
        self.assertEqual((again.status_code, again.json()['detail']), (400, PasswordResetRefused.EXPIRED))

    def test_should_answer_the_same_for_an_email_with_no_account(self) -> None:
        nobody, ada = self._ask('nobody@acme.dev'), self._ask('ada@acme.dev')

        self.assertEqual((nobody.status_code, nobody.json()), (ada.status_code, ada.json()))
        self.assertEqual(self.dispatch.call_count, 1)

    def test_should_refuse_a_made_up_code(self) -> None:
        self.assertEqual(self._confirm('bm9wZQ.not-a-token').status_code, 400)

    @override_settings(SIGN_IN_METHOD='firebase')
    def test_should_leave_the_reset_to_firebase_where_it_signs_in(self) -> None:
        answer = self._ask('ada@acme.dev')
        self.assertEqual((answer.status_code, answer.json()['detail']), (403, SignInRefused.FIREBASE_ONLY))
        self.dispatch.assert_not_called()
