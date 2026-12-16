"""Who sent a user, kept when the sign-in exchange creates their account."""

from __future__ import annotations

from unittest.mock import patch

from rest_framework.test import APITestCase

from apps.users.models import CustomUser, SignupAttribution
from apps.users.services import FirebaseAuthService

CLAIMS = {'uid': 'fb-new', 'email': 'new@dev.test', 'name': 'New Person', 'email_verified': True}
FROM_NEWSLETTER = {
    'utm_source': 'newsletter', 'utm_medium': 'email', 'utm_campaign': 'launch',
    'landing_path': '/pricing?utm_source=newsletter', 'first_seen_at': '2026-11-10T09:00:00Z',
}


@patch.object(FirebaseAuthService, 'verify_id_token', return_value=CLAIMS)
class SignupAttributionTests(APITestCase):
    def _exchange(self, attribution=None):
        body = {'firebase_token': 'token', 'timezone': 'Europe/London'}
        if attribution is not None:
            body['attribution'] = attribution
        return self.client.post('/api/auth/firebase/', body, format='json')

    def test_should_keep_who_sent_a_new_user(self, _verify) -> None:
        self.assertEqual(self._exchange(FROM_NEWSLETTER).status_code, 200)

        attribution = SignupAttribution.objects.get(user__email='new@dev.test')
        self.assertEqual((attribution.source, attribution.utm_campaign), ('newsletter', 'launch'))

    def test_should_never_overwrite_it_on_a_later_sign_in(self, _verify) -> None:
        self._exchange(FROM_NEWSLETTER)
        self._exchange({**FROM_NEWSLETTER, 'utm_source': 'twitter'})

        self.assertEqual(SignupAttribution.objects.get().utm_source, 'newsletter')

    def test_should_keep_nothing_for_a_direct_visit(self, _verify) -> None:
        self._exchange({})

        self.assertTrue(CustomUser.objects.filter(email='new@dev.test').exists())
        self.assertFalse(SignupAttribution.objects.exists())

    def test_should_name_the_referring_site_when_there_is_no_utm(self, _verify) -> None:
        self._exchange({'referrer': 'https://www.google.com/search?q=blacksmith'})

        self.assertEqual(SignupAttribution.objects.get().source, 'google.com')

    def test_should_cut_long_values_to_fit_rather_than_refuse_the_sign_up(self, _verify) -> None:
        response = self._exchange({'utm_campaign': 'x' * 900})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(SignupAttribution.objects.get().utm_campaign), 200)
