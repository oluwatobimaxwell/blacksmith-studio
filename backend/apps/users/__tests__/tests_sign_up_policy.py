"""A self-hosted instance makes accounts only for people it invited, whichever way it signs in."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.organizations.__tests__.factories import make_academy
from apps.organizations.enums import EnrollmentStatus, OrganizationKind
from apps.organizations.models import Enrollment

from apps.users.models import CustomUser
from apps.users.services import FirebaseAuthService
from apps.users.services.sign_up_policy import INVITE_ONLY_MESSAGE

CLAIMS = {'uid': 'fb-new', 'email': 'new@dev.test', 'name': 'New Person', 'email_verified': True}


@override_settings(SIGN_IN_METHOD='firebase')
@patch.object(FirebaseAuthService, 'verify_id_token', return_value=CLAIMS)
class SignUpPolicyTests(APITestCase):
    def _exchange(self):
        return self.client.post('/api/auth/firebase/', {'firebase_token': 'token'}, format='json')

    def _invite(self, *, expires_in: timedelta = timedelta(days=7)) -> None:
        Enrollment.objects.create(
            organization=make_academy(kind=OrganizationKind.TEAM), invited_email='New@dev.test',
            status=EnrollmentStatus.INVITED, invite_expires_at=timezone.now() + expires_in,
        )

    @override_settings(BILLING_MODE='usage')
    def test_should_refuse_an_account_to_someone_not_invited_on_a_self_hosted_instance(self, _verify) -> None:
        answer = self._exchange()
        self.assertEqual((answer.status_code, answer.json()['detail']), (400, INVITE_ONLY_MESSAGE))
        self.assertFalse(CustomUser.objects.filter(email='new@dev.test').exists())

    @override_settings(BILLING_MODE='usage')
    def test_should_make_the_account_for_someone_invited(self, _verify) -> None:
        self._invite()
        self.assertEqual(self._exchange().status_code, 200)
        self.assertTrue(CustomUser.objects.filter(email='new@dev.test').exists())

    @override_settings(BILLING_MODE='usage')
    def test_should_refuse_an_invitation_that_expired(self, _verify) -> None:
        self._invite(expires_in=timedelta(days=-1))
        self.assertEqual(self._exchange().status_code, 400)

    @override_settings(BILLING_MODE='usage')
    def test_should_still_sign_in_someone_who_has_an_account(self, _verify) -> None:
        CustomUser.objects.create_user(email='new@dev.test', password='x', first_name='New')
        self.assertEqual(self._exchange().status_code, 200)

    @override_settings(BILLING_MODE='credit')
    def test_should_let_anyone_sign_up_on_our_cloud(self, _verify) -> None:
        self.assertEqual(self._exchange().status_code, 200)

    @override_settings(BILLING_MODE='usage', SIGN_IN_METHOD='password')
    def test_should_refuse_an_email_and_password_sign_up_from_someone_not_invited(self, _verify) -> None:
        answer = self.client.post('/api/auth/register/', {
            'email': 'other@dev.test', 'first_name': 'O', 'last_name': 'P',
            'password': 'a-Long-pass-123', 'password_confirm': 'a-Long-pass-123',
        }, format='json')
        self.assertEqual(answer.status_code, 400)
        self.assertFalse(CustomUser.objects.filter(email='other@dev.test').exists())

    @override_settings(BILLING_MODE='usage')
    def test_should_make_the_owner_account_during_setup_without_an_invitation(self, _verify) -> None:
        user, created = FirebaseAuthService().get_or_create_user_for_claims(CLAIMS, bypass_sign_up_policy=True)
        self.assertTrue(created)
        self.assertEqual(user.email, 'new@dev.test')
