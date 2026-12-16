"""`AICreditMeterService` — billing-side primitives.

Model-aware charging (chat + voice) is covered by
`apps.ai.framework.__tests__.tests_ai_model_meter`; this file pins
the low-level `charge_with_spillover` / `precheck` primitives.
"""

from __future__ import annotations

from django.test import TestCase, override_settings

from apps.billing.enums import PeriodKind, UsageMetric
from apps.billing.exceptions import QuotaExceeded
from apps.billing.models import CreditWallet
from apps.billing.services import AICreditMeterService, BillingSubjectService
from apps.billing.services.plans.plan_service import PlanService
from apps.billing.services.usage.usage_repo import UsageRepo
from apps.billing.__tests__.factories import make_user, topup_wallet, upgrade_subject_to_plan


def _drain_included(subject) -> None:
    """Push the monthly counter past the plan's cap so the next
    consume must reach the purchased wallet. v2 dropped daily caps."""
    plan = PlanService().get_plan_for(subject)
    UsageRepo().increment(
        subject, UsageMetric.AI_CREDITS, plan.monthly_credits,
        period_kind=PeriodKind.MONTH,
    )


@override_settings(BILLING_ENABLED=True)
class ChargePrimitiveTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='chatter@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        upgrade_subject_to_plan(self.subject, 'max')

    def test_charge_decrements_wallet_when_included_exhausted(self) -> None:
        _drain_included(self.subject)
        topup_wallet(self.subject, 10)

        AICreditMeterService().charge_with_spillover(self.user, amount=3)

        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        self.assertEqual(wallet.purchased_balance, 7)

    def test_zero_amount_is_noop(self) -> None:
        # Router-class models declare credit_weight=0 — must not
        # raise or touch the wallet.
        _drain_included(self.subject)
        AICreditMeterService().charge_with_spillover(self.user, amount=0)

    @override_settings(BILLING_ENABLED=False)
    def test_charge_is_noop_when_billing_disabled(self) -> None:
        AICreditMeterService().charge_with_spillover(self.user, amount=999)


@override_settings(BILLING_ENABLED=True)
class PrecheckPrimitiveTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='pre@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        upgrade_subject_to_plan(self.subject, 'max')

    def test_precheck_passes_when_affordable(self) -> None:
        _drain_included(self.subject)
        topup_wallet(self.subject, 5)
        AICreditMeterService().precheck(self.user, amount=5)

    def test_precheck_raises_when_short(self) -> None:
        _drain_included(self.subject)
        topup_wallet(self.subject, 4)
        with self.assertRaises(QuotaExceeded):
            AICreditMeterService().precheck(self.user, amount=5)

    def test_precheck_does_not_charge(self) -> None:
        _drain_included(self.subject)
        topup_wallet(self.subject, 100)
        AICreditMeterService().precheck(self.user, amount=10)
        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        self.assertEqual(wallet.purchased_balance, 100)


@override_settings(BILLING_ENABLED=True)
class PlatformWorkspaceTests(TestCase):
    """The platform workspace holds the AI work we give away: whatever it uses is never charged or checked."""

    def setUp(self) -> None:
        from apps.organizations.services import PlatformWorkspace

        self.user = make_user(email='free@x.io')
        self.platform = PlatformWorkspace.get()

    def test_should_never_charge_the_platform_workspace(self) -> None:
        overrun = AICreditMeterService().charge_with_spillover(self.user, 500, organization=self.platform)

        self.assertEqual(overrun, 0)
        self.assertFalse(CreditWallet.objects.filter(organization=self.platform).exists())

    def test_should_let_any_amount_through_its_precheck(self) -> None:
        AICreditMeterService().precheck(self.user, 10_000_000, organization=self.platform)
