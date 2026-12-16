"""The wallet statement ledger — every debit/credit records a
`CreditWalletTransaction` with the exact balance before and after, and
the academy endpoint reads it back."""

from __future__ import annotations

from django.test import TestCase
from rest_framework.test import APITestCase

from apps.billing.models import CreditTransactionKind, CreditWalletTransaction
from apps.billing.services.credits.sources.wallet_credits import WalletCredits
from apps.billing.__tests__.factories import (
    make_academy_subject,
    make_subject,
    make_user,
    topup_wallet,
)


class AIChargeLedgerTests(TestCase):
    def setUp(self) -> None:
        self.subject = make_subject()

    def _txns(self):
        return list(
            CreditWalletTransaction.objects
            .filter(organization=self.subject.organization)
            .order_by('created_at')
        )

    def test_should_record_opening_and_closing_balance_on_a_debit(self) -> None:
        topup_wallet(self.subject, 100)
        WalletCredits(self.subject).spend(30)
        txns = self._txns()
        self.assertEqual(len(txns), 1)
        t = txns[0]
        self.assertEqual(t.kind, CreditTransactionKind.AI_CHARGE)
        self.assertEqual(t.delta, -30)
        self.assertEqual(t.balance_before, 100)
        self.assertEqual(t.balance_after, 70)

    def test_should_record_the_debited_amount_on_overrun_not_the_request(self) -> None:
        topup_wallet(self.subject, 20)
        overrun = WalletCredits(self.subject).spend(50)
        self.assertEqual(overrun, 30)
        t = self._txns()[0]
        self.assertEqual(t.delta, -20)          # only what the wallet held
        self.assertEqual(t.balance_before, 20)
        self.assertEqual(t.balance_after, 0)

    def test_should_not_record_a_charge_that_finds_the_wallet_empty(self) -> None:
        self.assertEqual(WalletCredits(self.subject).spend(50), 50)
        self.assertEqual(self._txns(), [])

    def test_should_keep_before_plus_delta_equals_after(self) -> None:
        topup_wallet(self.subject, 100)
        WalletCredits(self.subject).spend(40)
        WalletCredits(self.subject).spend(25)
        for t in self._txns():
            self.assertEqual(t.balance_before + t.delta, t.balance_after)


class AcademyCreditTransactionsEndpointTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@academy.io')
        self.subject = make_academy_subject(owner=self.owner)
        self.org_id = self.subject.organization.id
        self.client.force_authenticate(user=self.owner)

    def test_should_list_the_orgs_wallet_statement(self) -> None:
        topup_wallet(self.subject, 100)
        WalletCredits(self.subject).spend(15)
        resp = self.client.get(
            f'/api/billing/academy/{self.org_id}/credit-transactions/',
        )
        self.assertEqual(resp.status_code, 200)
        results = resp.data['results']
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]['delta'], -15)
        self.assertEqual(results[0]['balance_before'], 100)
        self.assertEqual(results[0]['balance_after'], 85)
