"""A signed-in request keeps when the person was last here."""

from __future__ import annotations

from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken

from apps.organizations.__tests__.factories import make_user
from apps.users.authentication import IMPERSONATOR_CLAIM


class LastSeenTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user(email='ada@dev.test')

    def visit(self, **claims):
        token = AccessToken.for_user(self.user)
        token.payload.update(claims)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        self.assertEqual(self.client.get('/api/auth/me/').status_code, 200)
        self.user.refresh_from_db()
        return self.user.last_login

    def seen(self, ago: timedelta):
        self.user.last_login = timezone.now() - ago
        self.user.save(update_fields=['last_login'])
        return self.user.last_login

    def test_should_keep_the_first_visit(self) -> None:
        self.assertIsNotNone(self.visit())

    def test_should_move_on_with_a_later_visit(self) -> None:
        before = self.seen(timedelta(hours=1))

        self.assertGreater(self.visit(), before)

    def test_should_write_once_for_requests_close_together(self) -> None:
        before = self.seen(timedelta(minutes=1))

        self.assertEqual(self.visit(), before)

    def test_should_not_count_someone_else_acting_as_them(self) -> None:
        self.assertIsNone(self.visit(**{IMPERSONATOR_CLAIM: 'staff'}))
