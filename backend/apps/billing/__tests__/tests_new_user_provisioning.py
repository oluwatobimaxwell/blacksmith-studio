"""New-user provisioning — a fresh signup must land usable: welcome
credits in the wallet (credit mode) and the personal workspace's starter
budgets + low-balance alert seeded. Provisioning rides the user post_save
signal, so creating a user is enough to exercise it."""

from __future__ import annotations

from django.test import TestCase, override_settings

from utils.pricing import SIGNUP_WELCOME_CREDITS

from apps.billing.models import CreditBudget, CreditWalletTransaction
from apps.billing.services import BillingSubjectService
from apps.billing.__tests__.factories import make_user


@override_settings(BILLING_MODE='credit')
class WelcomeCreditsTests(TestCase):
    def test_new_user_gets_the_signup_welcome_grant(self) -> None:
        user = make_user(email='newbie@x.io')
        subject = BillingSubjectService().for_user_subject(user)
        self.assertEqual(
            subject.wallet.purchased_balance, SIGNUP_WELCOME_CREDITS,
        )

    def test_welcome_grant_lands_on_the_statement_ledger(self) -> None:
        user = make_user(email='ledger@x.io')
        subject = BillingSubjectService().for_user_subject(user)
        txn = CreditWalletTransaction.objects.get(
            organization=subject.organization,
        )
        self.assertEqual(txn.delta, SIGNUP_WELCOME_CREDITS)
        self.assertEqual(
            (txn.balance_before, txn.balance_after),
            (0, SIGNUP_WELCOME_CREDITS),
        )


class PlanModeNoWelcomeCreditsTests(TestCase):
    # Default test billing mode is 'plan' — the monthly bundle covers
    # new users, so the wallet stays empty (no welcome grant needed).
    def test_plan_mode_leaves_wallet_empty(self) -> None:
        user = make_user(email='planmode@x.io')
        subject = BillingSubjectService().for_user_subject(user)
        self.assertEqual(subject.wallet.purchased_balance, 0)
        self.assertFalse(
            CreditWalletTransaction.objects.filter(
                organization=subject.organization,
            ).exists(),
        )


class DefaultBudgetsTests(TestCase):
    def test_personal_workspace_is_seeded_with_default_budgets(self) -> None:
        user = make_user(email='budgets@x.io')
        subject = BillingSubjectService().for_user_subject(user)
        budgets = CreditBudget.objects.filter(
            organization=subject.organization,
        )
        self.assertSetEqual(
            {b.scope for b in budgets}, {'all_members', 'all_projects'},
        )
        self.assertTrue(all(b.is_active for b in budgets))

    def test_personal_workspace_gets_low_balance_threshold(self) -> None:
        user = make_user(email='threshold@x.io')
        subject = BillingSubjectService().for_user_subject(user)
        self.assertEqual(subject.wallet.low_balance_threshold, 500)
