"""A browser still signed in as a user who has since been deleted can
sign in again, and its refresh token stops working."""

from __future__ import annotations

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()

NOBODY = 10**12


class StaleSessionTests(APITestCase):
    def setUp(self) -> None:
        self.user = User.objects.create_user(email='ada@example.com', password='TestPass123!', first_name='Ada')

    def tokens_for_nobody(self) -> RefreshToken:
        refresh = RefreshToken.for_user(self.user)
        refresh[api_settings.USER_ID_CLAIM] = NOBODY
        return refresh

    def test_should_sign_in_with_a_deleted_users_token_still_sent(self) -> None:
        stale = self.tokens_for_nobody().access_token

        response = self.client.post(
            '/api/auth/login/', {'email': 'ada@example.com', 'password': 'TestPass123!'},
            HTTP_AUTHORIZATION=f'Bearer {stale}',
        )

        self.assertEqual(response.status_code, 200)

    def test_should_not_refresh_a_deleted_users_token(self) -> None:
        response = self.client.post('/api/auth/refresh/', {'refresh': str(self.tokens_for_nobody())})

        self.assertEqual(response.status_code, 401)

    def test_should_not_refresh_a_deactivated_users_token(self) -> None:
        refresh = RefreshToken.for_user(self.user)
        User.objects.filter(pk=self.user.pk).update(is_active=False)

        response = self.client.post('/api/auth/refresh/', {'refresh': str(refresh)})

        self.assertEqual(response.status_code, 401)

    def test_should_refresh_a_token_for_a_user_still_here(self) -> None:
        response = self.client.post('/api/auth/refresh/', {'refresh': str(RefreshToken.for_user(self.user))})

        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.json())
