"""How people sign in: our cloud with Firebase, a self-hosted instance as its setup chose, and one set up before there
was a choice with Firebase when it has a Firebase project."""

from __future__ import annotations

from django.test import SimpleTestCase, override_settings
from rest_framework.test import APITestCase

from apps.users.models.enums import SignInMethod
from apps.users.services import SignIn, SignInRefused


class SignInMethodTests(SimpleTestCase):
    def test_should_sign_in_with_firebase_on_our_cloud(self) -> None:
        with override_settings(BILLING_MODE='credit', SIGN_IN_METHOD='password'):
            self.assertIs(SignIn.method(), SignInMethod.FIREBASE)

    def test_should_sign_in_as_a_self_hosted_instance_chose(self) -> None:
        with override_settings(BILLING_MODE='usage', SIGN_IN_METHOD='firebase'):
            self.assertIs(SignIn.method(), SignInMethod.FIREBASE)

    def test_should_keep_firebase_for_an_instance_set_up_with_it_before_there_was_a_choice(self) -> None:
        with override_settings(BILLING_MODE='usage', SIGN_IN_METHOD='', FIREBASE_PROJECT_ID='acme'):
            self.assertIs(SignIn.method(), SignInMethod.FIREBASE)

    def test_should_use_its_own_accounts_when_nothing_says_firebase(self) -> None:
        with override_settings(BILLING_MODE='usage', SIGN_IN_METHOD=''):
            self.assertIs(SignIn.method(), SignInMethod.PASSWORD)

    def test_should_refuse_the_way_in_it_does_not_offer(self) -> None:
        with (
            override_settings(BILLING_MODE='usage', SIGN_IN_METHOD='password'),
            self.assertRaises(SignInRefused) as refused,
        ):
            SignIn.require(SignInMethod.FIREBASE)
        self.assertEqual(refused.exception.said, SignInRefused.PASSWORD_ONLY)


@override_settings(BILLING_MODE='usage', SIGN_IN_METHOD='password')
class OwnAccountsEndpointTests(APITestCase):
    def test_should_say_how_people_sign_in(self) -> None:
        self.assertEqual(self.client.get('/api/instance/').json()['sign_in_method'], 'password')

    def test_should_refuse_a_firebase_sign_in(self) -> None:
        answer = self.client.post('/api/auth/firebase/', {'firebase_token': 'token'}, format='json')
        self.assertEqual((answer.status_code, answer.json()['detail']), (403, SignInRefused.PASSWORD_ONLY))

    @override_settings(SIGN_IN_METHOD='firebase')
    def test_should_refuse_an_email_sign_up_where_firebase_signs_in(self) -> None:
        answer = self.client.post('/api/auth/register/', {'email': 'a@dev.test'}, format='json')
        self.assertEqual((answer.status_code, answer.json()['detail']), (403, SignInRefused.FIREBASE_ONLY))
