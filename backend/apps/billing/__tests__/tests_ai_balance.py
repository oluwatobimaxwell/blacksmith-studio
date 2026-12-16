"""A self-hosted workspace's view of what is left on its own AI accounts."""

from __future__ import annotations

from unittest.mock import MagicMock, patch

import requests
from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase

from apps.organizations.__tests__.factories import make_academy, make_user
from apps.organizations.enums import OrganizationKind

DEEPSEEK_ANSWER = {
    'is_available': True,
    'balance_infos': [{'currency': 'USD', 'total_balance': '12.40', 'topped_up_balance': '10.00', 'granted_balance': '2.40'}],
}
KEYS = {'DEEPSEEK_API_KEY': 'sk-deepseek', 'ANTHROPIC_API_KEY': 'sk-ant', 'OPENAI_API_KEY': ''}


@patch('apps.billing.services.ai_accounts.kinds.ai_account.InstanceValues.get', side_effect=lambda name: KEYS.get(name, ''))
class AiBalanceTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.org = make_academy(owner=self.owner, kind=OrganizationKind.TEAM)
        self.client.force_authenticate(self.owner)
        cache.clear()

    def _get(self):
        return self.client.get(f'/api/billing/academy/{self.org.pk}/ai-balance/')

    @override_settings(BILLING_MODE='usage')
    def test_should_show_the_deepseek_balance_and_the_other_providers_in_use(self, _values) -> None:
        with patch('apps.billing.services.ai_accounts.providers.deepseek_account.requests.get', return_value=MagicMock(json=lambda: DEEPSEEK_ANSWER)):
            answer = self._get()
        self.assertEqual(answer.status_code, 200)
        deepseek, anthropic = answer.json()
        self.assertEqual((deepseek['name'], deepseek['balance']['amounts'][0]['total']), ('DeepSeek', '12.40'))
        self.assertEqual((anthropic['name'], anthropic['shares_balance'], anthropic['balance']), ('Anthropic', False, None))

    @override_settings(BILLING_MODE='usage')
    def test_should_show_no_balance_when_deepseek_does_not_answer(self, _values) -> None:
        with patch('apps.billing.services.ai_accounts.providers.deepseek_account.requests.get', side_effect=requests.ConnectionError):
            answer = self._get()
        self.assertEqual((answer.status_code, answer.json()[0]['balance']), (200, None))

    @override_settings(BILLING_MODE='credit')
    def test_should_not_be_found_where_the_workspace_buys_credits(self, _values) -> None:
        self.assertEqual(self._get().status_code, 404)

    @override_settings(BILLING_MODE='usage')
    def test_should_refuse_someone_who_does_not_look_after_billing(self, _values) -> None:
        self.client.force_authenticate(make_user(email='member@example.com'))
        self.assertEqual(self._get().status_code, 403)

    @override_settings(BILLING_MODE='usage')
    def test_should_ask_deepseek_once_for_pages_opened_close_together(self, _values) -> None:
        with patch('apps.billing.services.ai_accounts.providers.deepseek_account.requests.get', return_value=MagicMock(json=lambda: DEEPSEEK_ANSWER)) as ask:
            self._get()
            self._get()
        self.assertEqual(ask.call_count, 1)
