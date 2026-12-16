"""`BILLING_MODE='credit'` — pure prepaid metering.

Credit mode ignores the plan's monthly bundle and plan limits: an
action is allowed iff the org's purchased wallet can cover it, and the
wallet is debited directly. The past-due gate doesn't apply (there's no
subscription to be past-due on). Plan mode (the default) is unchanged —
the boundary test at the bottom confirms it still gates.
"""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.billing.enums import PeriodKind, UsageMetric
from apps.billing.services import QuotaService, WorkspaceStanding
from apps.billing.__tests__.factories import make_subject, topup_wallet, upgrade_subject_to_plan


@override_settings(BILLING_ENABLED=True, BILLING_MODE='credit')
class CreditModeAICreditTests(TestCase):
    def setUp(self) -> None:
        self.svc = QuotaService()
        self.subject = make_subject()  # default plan carries a monthly bundle

    def test_should_charge_wallet_directly_ignoring_monthly_bundle(self) -> None:
        topup_wallet(self.subject, credits=5)
        self.svc.spend_ai_credits(self.subject, amount=2)
        self.subject.wallet.refresh_from_db()
        # Plan mode would have spent the free monthly bundle and left the
        # wallet at 5; credit mode debits the wallet.
        self.assertEqual(self.subject.wallet.purchased_balance, 3)

    def test_should_not_touch_the_monthly_counter(self) -> None:
        topup_wallet(self.subject, credits=5)
        self.svc.spend_ai_credits(self.subject, amount=2)
        used = self.svc.current_usage(
            self.subject, UsageMetric.AI_CREDITS, period_kind=PeriodKind.MONTH,
        )
        self.assertEqual(used, 0)

    def test_should_block_and_not_debit_when_wallet_cannot_cover(self) -> None:
        topup_wallet(self.subject, credits=1)
        result = self.svc.check_ai_credits_available(self.subject, 2)
        self.assertFalse(result.allowed)
        self.assertTrue(result.has_topup_option)
        self.subject.wallet.refresh_from_db()
        self.assertEqual(self.subject.wallet.purchased_balance, 1)

    def test_spending_should_drain_wallet_and_return_overrun(self) -> None:
        topup_wallet(self.subject, credits=3)
        overrun = self.svc.spend_ai_credits(
            self.subject, amount=5,
        )
        self.assertEqual(overrun, 2)
        self.subject.wallet.refresh_from_db()
        self.assertEqual(self.subject.wallet.purchased_balance, 0)

    def test_check_available_should_reflect_wallet_balance(self) -> None:
        topup_wallet(self.subject, credits=4)
        self.assertTrue(
            self.svc.check_ai_credits_available(self.subject, 4).allowed,
        )
        self.assertFalse(
            self.svc.check_ai_credits_available(self.subject, 5).allowed,
        )

    def test_should_unlock_plan_limits(self) -> None:
        # A plan's live-preview cap; credit mode must ignore it.
        upgrade_subject_to_plan(self.subject, 'lite')
        self.svc.require_under(self.subject, 'live_previews', 1, lambda: 20)

    def test_should_ignore_past_due_subscription(self) -> None:
        sub = self.subject.subscription
        sub.status = 'past_due'
        sub.current_period_end = timezone.now() - timedelta(days=30)
        sub.save()
        self.assertIsNone(WorkspaceStanding(self.subject).refusal)
        topup_wallet(self.subject, credits=1)
        self.svc.spend_ai_credits(self.subject, amount=1)  # must not raise


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class PlanModeBoundaryTests(TestCase):
    """The default mode still gates on subscription state."""

    def test_should_block_writes_when_past_due_beyond_grace(self) -> None:
        subject = make_subject()
        sub = subject.subscription
        sub.status = 'past_due'
        sub.current_period_end = timezone.now() - timedelta(days=30)
        sub.save()
        self.assertIsNotNone(WorkspaceStanding(subject).refusal)
