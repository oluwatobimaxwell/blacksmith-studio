"""`QuotaService` — the live-preview cap, grandfathering, AI-credit two-bucket walk."""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.billing.exceptions import QuotaExceeded
from apps.billing.services import QuotaService
from apps.billing.__tests__.factories import (
    make_subject,
    topup_wallet,
    upgrade_subject_to_plan,
)


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class RequireUnderTests(TestCase):
    """The one count a plan still caps (live previews), its count kept by
    its owner."""

    def setUp(self) -> None:
        self.svc = QuotaService()
        self.subject = make_subject()
        upgrade_subject_to_plan(self.subject, 'plus')

    def test_should_allow_one_more_under_the_cap(self) -> None:
        self.svc.require_under(self.subject, 'live_previews', 2, lambda: 1)

    def test_should_refuse_one_more_at_the_cap(self) -> None:
        with self.assertRaises(QuotaExceeded) as ctx:
            self.svc.require_under(self.subject, 'live_previews', 2, lambda: 2)
        self.assertEqual((ctx.exception.result.metric, ctx.exception.result.limit), ('live_previews', 2))

    def test_should_not_count_without_a_cap(self) -> None:
        def count() -> int:
            raise AssertionError('counted with no cap')

        self.svc.require_under(self.subject, 'live_previews', None, count)

    def test_should_let_a_grandfathered_workspace_past_the_cap(self) -> None:
        sub = self.subject.subscription
        sub.grandfathered_until = timezone.now() + timedelta(days=30)
        sub.save()

        self.svc.require_under(self.subject, 'live_previews', 2, lambda: 9)

    @override_settings(BILLING_ENABLED=False)
    def test_should_allow_anything_with_billing_off(self) -> None:
        self.svc.require_under(self.subject, 'live_previews', 0, lambda: 9)


@override_settings(BILLING_ENABLED=True)
class AICreditBucketWalkTests(TestCase):
    """Two tiers: monthly bundle → wallet (topup).

    v2 dropped daily caps. The monthly bundle is the only included
    pool; topup credits handle overflow.
    """

    def setUp(self) -> None:
        from apps.billing.plans import get_plan
        self.svc = QuotaService()
        self.subject = make_subject()
        upgrade_subject_to_plan(self.subject, 'lite')
        self.plan = get_plan('lite')  # monthly_credits=3,000

    def test_should_refuse_at_monthly_cap_when_no_wallet(self) -> None:
        from apps.billing.enums import PeriodKind, UsageMetric
        from apps.billing.services.usage.usage_repo import UsageRepo
        UsageRepo().increment(
            self.subject, UsageMetric.AI_CREDITS,
            self.plan.monthly_credits,
            period_kind=PeriodKind.MONTH,
        )
        result = self.svc.check_ai_credits_available(self.subject, 1)
        self.assertFalse(result.allowed)
        self.assertTrue(result.has_topup_option)

    def test_wallet_kicks_in_after_monthly_exhausted(self) -> None:
        from apps.billing.enums import PeriodKind, UsageMetric
        from apps.billing.services.usage.usage_repo import UsageRepo
        UsageRepo().increment(
            self.subject, UsageMetric.AI_CREDITS,
            self.plan.monthly_credits,
            period_kind=PeriodKind.MONTH,
        )
        topup_wallet(self.subject, credits=10)
        for _ in range(10):
            self.svc.spend_ai_credits(self.subject, 1)
        wallet = self.subject.wallet
        wallet.refresh_from_db()
        self.assertEqual(wallet.purchased_balance, 0)
        self.assertFalse(self.svc.check_ai_credits_available(self.subject, 1).allowed)

    def test_purchased_credits_ignore_monthly_cap(self) -> None:
        from apps.billing.enums import PeriodKind, UsageMetric
        from apps.billing.services.usage.usage_repo import UsageRepo
        UsageRepo().increment(
            self.subject, UsageMetric.AI_CREDITS,
            self.plan.monthly_credits,
            period_kind=PeriodKind.MONTH,
        )
        topup_wallet(self.subject, credits=100)
        for _ in range(20):
            self.svc.spend_ai_credits(self.subject, 1)
        self.subject.wallet.refresh_from_db()
        self.assertEqual(self.subject.wallet.purchased_balance, 80)
