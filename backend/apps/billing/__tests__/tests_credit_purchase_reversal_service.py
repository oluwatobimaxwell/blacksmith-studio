"""Taking credits back out of a wallet.

Two doors into one rule: an admin undoing a manual sale, and the
provider telling us it refunded one. What is worth holding is that
the balance, the statement and the purchase row always agree
afterwards — and that the door an admin can open only opens onto
rows we wrote ourselves.
"""

from __future__ import annotations

from django.db.models import F
from django.test import TestCase

from apps.billing.enums import (
    CreditPurchaseStatus,
    CreditTransactionKind,
    PaymentProvider,
)
from apps.billing.models import (
    CreditPurchase,
    CreditWallet,
    CreditWalletTransaction,
)
from apps.billing.services import (
    CreditPurchaseReversalService,
    ManualCreditPurchaseService,
    PurchaseNotReversible,
)
from apps.organizations.services import OrganizationService
from apps.users.models import CustomUser


class CreditPurchaseReversalServiceTests(TestCase):
    def setUp(self) -> None:
        owner = CustomUser.objects.create_user(
            email='owner@example.com', password='x', first_name='O',
        )
        self.org = OrganizationService().create_academy(
            name='Lagos Code', owner=owner, billing_email='b@x.io',
        )
        self.wallet = CreditWallet.objects.get(organization=self.org)
        self.service = CreditPurchaseReversalService()

    def _manual(self, credits: int = 500) -> CreditPurchase:
        return ManualCreditPurchaseService().record(
            organization=self.org,
            credits_added=credits,
            amount_paid_cents=12000,
            reference='BankRef #1',
        )

    def _provider_purchase(self, credits: int = 500) -> CreditPurchase:
        return CreditPurchase.objects.create(
            organization=self.org,
            credits_added=credits,
            amount_paid_cents=12000,
            provider=PaymentProvider.STRIPE,
            provider_checkout_session_id='cs_test_1',
            provider_payment_intent_id='pi_test_1',
            status=CreditPurchaseStatus.SUCCEEDED,
        )

    def _spend(self, credits: int) -> None:
        """Stand in for AI usage between the sale and the reversal."""
        CreditWallet.objects.filter(pk=self.wallet.pk).update(
            purchased_balance=F('purchased_balance') - credits,
        )

    # ── the ordinary path ─────────────────────────────────────────

    def test_should_take_the_credits_back_and_mark_it_reversed(self) -> None:
        purchase = self._manual()

        outcome = self.service.reverse_manual(
            purchase=purchase, reason='Transfer bounced',
        )

        purchase.refresh_from_db()
        self.wallet.refresh_from_db()
        self.assertEqual(purchase.status, CreditPurchaseStatus.REVERSED)
        self.assertEqual(outcome.credits_removed, 500)
        self.assertEqual(outcome.credits_short, 0)
        self.assertEqual(outcome.balance_after, 0)
        self.assertEqual(self.wallet.purchased_balance, 0)

    def test_should_write_the_statement_line_the_balance_came_from(
        self,
    ) -> None:
        """The wallet's own docstring promises a row per mutation, and
        a balance that dropped with nothing beside it is a support
        ticket nobody can answer."""
        purchase = self._manual()

        self.service.reverse_manual(
            purchase=purchase, reason='Recorded twice by mistake',
        )

        line = CreditWalletTransaction.objects.filter(
            organization=self.org,
        ).first()
        self.assertEqual(line.kind, CreditTransactionKind.ADJUSTMENT)
        self.assertEqual(line.delta, -500)
        self.assertEqual(line.balance_before, 500)
        self.assertEqual(line.balance_after, 0)
        self.assertIn('Recorded twice by mistake', line.reason)

    def test_should_leave_the_rest_of_the_balance_alone(self) -> None:
        """Reversing one sale is not emptying the wallet: credits from
        anywhere else stay where they are."""
        self._manual(200)
        second = self._manual(500)

        self.service.reverse_manual(purchase=second, reason='Bounced')

        self.wallet.refresh_from_db()
        self.assertEqual(self.wallet.purchased_balance, 200)

    # ── the wallet that cannot cover it ───────────────────────────

    def test_should_take_what_is_there_and_report_the_shortfall(
        self,
    ) -> None:
        """A wallet floors at zero, and by now the credits may be
        spent. Refusing would leave a sale on the books that is not
        coming back."""
        purchase = self._manual(500)
        self._spend(400)

        outcome = self.service.reverse_manual(
            purchase=purchase, reason='Bounced',
        )

        self.wallet.refresh_from_db()
        purchase.refresh_from_db()
        self.assertEqual(outcome.credits_removed, 100)
        self.assertEqual(outcome.credits_short, 400)
        self.assertEqual(outcome.balance_after, 0)
        self.assertEqual(self.wallet.purchased_balance, 0)
        self.assertEqual(purchase.status, CreditPurchaseStatus.REVERSED)

    # ── what an admin may not touch ───────────────────────────────

    def test_should_refuse_a_purchase_the_provider_owns(self) -> None:
        """Reversing a Stripe row here leaves the customer holding
        their money and our books saying otherwise."""
        purchase = self._provider_purchase()

        with self.assertRaises(PurchaseNotReversible) as caught:
            self.service.reverse_manual(purchase=purchase, reason='Nope')

        purchase.refresh_from_db()
        self.assertEqual(purchase.status, CreditPurchaseStatus.SUCCEEDED)
        self.assertIn('Stripe', str(caught.exception))

    def test_should_refuse_a_purchase_that_is_already_reversed(self) -> None:
        purchase = self._manual()
        self.service.reverse_manual(purchase=purchase, reason='Bounced')

        with self.assertRaises(PurchaseNotReversible):
            self.service.reverse_manual(purchase=purchase, reason='Again')

        self.wallet.refresh_from_db()
        self.assertEqual(self.wallet.purchased_balance, 0)
        self.assertEqual(
            CreditWalletTransaction.objects.filter(
                organization=self.org,
                kind=CreditTransactionKind.ADJUSTMENT,
            ).count(),
            1,
        )

    def test_should_require_a_reason(self) -> None:
        purchase = self._manual()

        with self.assertRaises(ValueError):
            self.service.reverse_manual(purchase=purchase, reason='   ')

        purchase.refresh_from_db()
        self.assertEqual(purchase.status, CreditPurchaseStatus.SUCCEEDED)

    # ── the other door ────────────────────────────────────────────

    def test_should_mark_a_provider_refund_refunded_not_reversed(
        self,
    ) -> None:
        """Both stop counting toward revenue; only one of them means
        the customer has their money back."""
        purchase = self._provider_purchase()
        CreditWallet.objects.filter(pk=self.wallet.pk).update(
            purchased_balance=500,
        )

        outcome = self.service.apply_provider_refund(purchase=purchase)

        purchase.refresh_from_db()
        self.assertEqual(purchase.status, CreditPurchaseStatus.REFUNDED)
        self.assertEqual(outcome.credits_removed, 500)

    def test_should_not_debit_twice_for_a_replayed_webhook(self) -> None:
        purchase = self._provider_purchase()
        CreditWallet.objects.filter(pk=self.wallet.pk).update(
            purchased_balance=500,
        )
        self.service.apply_provider_refund(purchase=purchase)

        outcome = self.service.apply_provider_refund(purchase=purchase)

        self.wallet.refresh_from_db()
        self.assertEqual(outcome.credits_removed, 0)
        self.assertEqual(self.wallet.purchased_balance, 0)
