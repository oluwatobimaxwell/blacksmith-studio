"""`BILLING_MODE='usage'`: an instance a team runs on its own AI keys.

Every charge is counted by the month, so usage shows, but nothing is
refused for want of credits, no plan caps or standing apply, and every
buying endpoint is gone.
"""

from __future__ import annotations

from datetime import timedelta

from django.core.checks import run_checks
from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.billing.enums import PeriodKind, UsageMetric
from apps.billing.mode import billing_mode_for, is_plan_mode_for
from apps.billing.services import QuotaService, WorkspaceStanding
from apps.billing.tasks import low_balance_alert_sweep
from apps.billing.__tests__.factories import make_subject, make_user, topup_wallet, upgrade_subject_to_plan


@override_settings(BILLING_ENABLED=True, BILLING_MODE='usage')
class UsageModeQuotaTests(TestCase):
    def setUp(self) -> None:
        self.svc = QuotaService()
        self.subject = make_subject()

    def test_should_read_usage_for_every_workspace(self) -> None:
        self.assertEqual(billing_mode_for(self.subject.organization), 'usage')
        self.assertFalse(is_plan_mode_for(self.subject.organization))

    def test_should_count_a_charge_with_an_empty_wallet(self) -> None:
        self.svc.spend_ai_credits(self.subject, amount=7)
        used = self.svc.current_usage(self.subject, UsageMetric.AI_CREDITS, period_kind=PeriodKind.MONTH)
        self.assertEqual(used, 7)

    def test_should_leave_the_wallet_untouched(self) -> None:
        topup_wallet(self.subject, credits=5)
        self.svc.spend_ai_credits(self.subject, amount=3)
        self.subject.wallet.refresh_from_db()
        self.assertEqual(self.subject.wallet.purchased_balance, 5)

    def test_spending_should_count_all_and_return_no_overrun(self) -> None:
        overrun = self.svc.spend_ai_credits(self.subject, amount=50)
        self.assertEqual(overrun, 0)
        used = self.svc.current_usage(self.subject, UsageMetric.AI_CREDITS, period_kind=PeriodKind.MONTH)
        self.assertEqual(used, 50)

    def test_should_allow_any_amount_before_the_call(self) -> None:
        result = self.svc.check_ai_credits_available(self.subject, 10_000)
        self.assertTrue(result.allowed)
        self.assertFalse(result.has_topup_option)

    def test_should_ignore_plan_caps(self) -> None:
        upgrade_subject_to_plan(self.subject, 'lite')
        self.svc.require_under(self.subject, 'live_previews', 1, lambda: 20)

    def test_should_ignore_a_payment_past_due(self) -> None:
        sub = self.subject.subscription
        sub.status = 'past_due'
        sub.current_period_end = timezone.now() - timedelta(days=30)
        sub.save()
        self.assertIsNone(WorkspaceStanding(self.subject).refusal)
        self.svc.spend_ai_credits(self.subject, amount=1)

    def test_should_send_no_low_balance_alerts(self) -> None:
        wallet = self.subject.wallet
        wallet.low_balance_threshold = 100
        wallet.save()
        self.assertEqual(low_balance_alert_sweep(), {'wallets_alerted': 0})


@override_settings(BILLING_ENABLED=True, BILLING_MODE='usage')
class UsageModeBuyingTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient()
        self.client.force_authenticate(make_user())

    def test_should_hide_the_checkout(self) -> None:
        response = self.client.post(reverse('billing-checkout-session'), {}, format='json')
        self.assertEqual(response.status_code, 404)

    def test_should_hide_the_credit_checkout(self) -> None:
        response = self.client.post(reverse('billing-credit-checkout-session'), {}, format='json')
        self.assertEqual(response.status_code, 404)

    def test_should_hide_the_payment_webhook(self) -> None:
        response = APIClient().post(reverse('payment-provider-webhook', args=['stripe']), {}, format='json')
        self.assertEqual(response.status_code, 404)

    def test_should_need_no_payment_provider(self) -> None:
        with override_settings(STRIPE_API_KEY='', FLUTTERWAVE_SECRET_KEY='', PAYSTACK_SECRET_KEY=''):
            ids = {message.id for message in run_checks()}
        self.assertNotIn('billing.E003', ids)
