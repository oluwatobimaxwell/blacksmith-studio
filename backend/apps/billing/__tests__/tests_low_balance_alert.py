"""Low-balance alert — one-shot notify when the purchased wallet drops
below its threshold, re-armed on top-up, plus the threshold config
endpoint."""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.billing.services import BillingSubjectService, CreditPurchaseService
from apps.billing.services.credits.low_balance_alert_service import LowBalanceAlertService
from apps.billing.__tests__.factories import make_subject, make_user
from apps.billing.__tests__.tests_credit_purchase_service import _credit_event

_SVC = 'apps.billing.services.credits.low_balance_alert_service'


def spend_plan_credits(subject) -> None:
    """The month's plan credits used up, so only bought ones are left."""
    from apps.billing.enums import PeriodKind, UsageMetric
    from apps.billing.services import CreditBalance
    from apps.billing.services.usage.usage_repo import UsageRepo

    left = CreditBalance.of(subject).included_remaining_month
    UsageRepo().increment(subject, UsageMetric.AI_CREDITS, left, period_kind=PeriodKind.MONTH)


@override_settings(BILLING_ENABLED=True)
class LowBalanceAlertServiceTests(TestCase):
    def setUp(self) -> None:
        self.subject = make_subject()
        self.wallet = self.subject.wallet
        spend_plan_credits(self.subject)

    def _set(self, *, balance: int, threshold: int, alerted=None) -> None:
        self.wallet.purchased_balance = balance
        self.wallet.low_balance_threshold = threshold
        self.wallet.low_balance_alerted_at = alerted
        self.wallet.save()

    def _alert(self) -> bool:
        with patch(f'{_SVC}.LowBalanceEmail'), patch(
            'apps.notifications.services.NotificationDispatcher',
        ):
            return LowBalanceAlertService().alert(self.wallet)

    def test_should_alert_and_stamp_when_below_threshold(self) -> None:
        self._set(balance=40, threshold=100)
        self.assertTrue(self._alert())
        self.wallet.refresh_from_db()
        self.assertIsNotNone(self.wallet.low_balance_alerted_at)

    def test_should_notify_owner_and_send_email(self) -> None:
        org = self.subject.organization
        org.billing_email = 'owner@x.io'
        org.save(update_fields=['billing_email'])
        self._set(balance=40, threshold=100)
        with patch(f'{_SVC}.LowBalanceEmail') as email, patch(
            'apps.notifications.services.NotificationDispatcher',
        ) as disp:
            LowBalanceAlertService().alert(self.wallet)
        disp.return_value.dispatch.assert_called()
        email.return_value.send.assert_called_once()

    def test_should_not_alert_while_plan_credits_are_left(self) -> None:
        subject = make_subject(user=make_user(email='fresh@x.io'))
        wallet = subject.wallet
        wallet.purchased_balance = 0
        wallet.low_balance_threshold = 100
        wallet.save()

        with patch(f'{_SVC}.LowBalanceEmail'), patch('apps.notifications.services.NotificationDispatcher'):
            self.assertFalse(LowBalanceAlertService().alert(wallet))

    def test_should_noop_when_threshold_disabled(self) -> None:
        self._set(balance=1, threshold=0)
        self.assertFalse(self._alert())

    def test_should_noop_when_balance_at_or_above_threshold(self) -> None:
        self._set(balance=100, threshold=100)
        self.assertFalse(self._alert())

    def test_should_noop_when_already_alerted(self) -> None:
        self._set(balance=40, threshold=100, alerted=timezone.now())
        self.assertFalse(self._alert())

    def test_recipients_include_owner(self) -> None:
        recipients = LowBalanceAlertService.recipients(self.subject.organization)
        self.assertIn(
            self.subject.organization.created_by_id,
            [u.pk for u in recipients],
        )


@override_settings(BILLING_ENABLED=True)
class LowBalanceEmailRenderTests(TestCase):
    def test_should_send_branded_html_carrying_the_balance(self) -> None:
        from django.core import mail

        from apps.billing.emails import LowBalanceEmail

        subject = make_subject()
        org = subject.organization
        org.billing_email = 'owner@x.io'
        org.name = 'Acme'
        org.save(update_fields=['billing_email', 'name'])

        LowBalanceEmail(subject=subject, balance=40, threshold=100).send()

        self.assertEqual(len(mail.outbox), 1)
        message = mail.outbox[0]
        self.assertEqual(message.to, ['owner@x.io'])
        self.assertIn('credit', message.subject.lower())
        # Plain-text fallback still present.
        self.assertIn('40', message.body)

        # A branded HTML alternative is attached and carries the numbers,
        # workspace name, and the buy-credits CTA.
        self.assertEqual(len(message.alternatives), 1)
        html, mime = message.alternatives[0]
        self.assertEqual(mime, 'text/html')
        for needle in ('40', '100', 'Acme', 'Buy credits', '/settings/billing'):
            self.assertIn(needle, html)


@override_settings(BILLING_ENABLED=True)
class LowBalanceRearmOnTopUpTests(TestCase):
    def test_topup_should_clear_the_alert_stamp(self) -> None:
        user = make_user(email='rearm@x.io')
        subject = BillingSubjectService().for_user_subject(user)
        wallet = subject.wallet
        wallet.low_balance_alerted_at = timezone.now()
        wallet.save(update_fields=['low_balance_alerted_at'])

        CreditPurchaseService().credit_wallet_from_event(
            _credit_event(str(user.pk), credits=500, session_id='cs_rearm'),
        )
        wallet.refresh_from_db()
        self.assertIsNone(wallet.low_balance_alerted_at)


@override_settings(BILLING_ENABLED=True)
class LowBalanceSweepTests(TestCase):
    def test_sweep_should_alert_only_eligible_wallets(self) -> None:
        from apps.billing.tasks import low_balance_alert_sweep

        # Eligible: plan credits spent, bought ones below threshold, not yet alerted.
        low_subject = make_subject(make_user(email='low@x.io'))
        spend_plan_credits(low_subject)
        low = low_subject.wallet
        low.purchased_balance, low.low_balance_threshold = 30, 100
        low.save()
        # Ineligible: healthy balance.
        healthy = make_subject(make_user(email='ok@x.io')).wallet
        healthy.purchased_balance, healthy.low_balance_threshold = 500, 100
        healthy.save()

        with patch(f'{_SVC}.LowBalanceEmail'), patch(
            'apps.notifications.services.NotificationDispatcher',
        ):
            result = low_balance_alert_sweep()

        self.assertEqual(result['wallets_alerted'], 1)
        low.refresh_from_db()
        self.assertIsNotNone(low.low_balance_alerted_at)


@override_settings(BILLING_ENABLED=True)
class CreditAlertThresholdEndpointTests(APITestCase):
    def test_patch_should_set_threshold_and_get_should_return_it(self) -> None:
        user = make_user(email='cfg@x.io')
        self.client.force_authenticate(user)

        resp = self.client.patch(
            '/api/billing/credits/alert/', {'low_balance_threshold': 250},
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()['low_balance_threshold'], 250)

        get = self.client.get('/api/billing/credits/')
        self.assertEqual(get.json()['low_balance_threshold'], 250)

    def test_patch_should_reject_negative_threshold(self) -> None:
        user = make_user(email='bad@x.io')
        self.client.force_authenticate(user)
        resp = self.client.patch(
            '/api/billing/credits/alert/', {'low_balance_threshold': -5},
        )
        self.assertEqual(resp.status_code, 400)
