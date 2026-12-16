"""`RefundService.handle` — wallet decrement with floor-at-zero clamp.
Refunds that don't match a CreditPurchase (e.g. subscription-invoice
refunds) are ignored silently."""

from __future__ import annotations

from django.test import TestCase

from apps.billing.enums import CreditPurchaseStatus
from apps.billing.models import CreditPurchase
from apps.billing.providers.base import NormalizedEvent, SubjectRef
from apps.billing.services import BillingSubjectService, CreditPurchaseService, RefundService
from apps.billing.__tests__.factories import make_user


def _credit_purchase_event(
    *, user_id: str, credits: int = 500, session_id: str = 'cs_x',
    payment_intent: str = 'pi_x',
) -> NormalizedEvent:
    return NormalizedEvent(
        provider='stripe',
        external_event_id='evt_credit',
        event_type='checkout.session.completed',
        kind='checkout_completed_credits',
        subject_ref=SubjectRef(kind='user', id=user_id),
        payload={'data': {'object': {
            'id': session_id, 'object': 'checkout.session', 'mode': 'payment',
            'amount_total': credits * 5,
            'payment_intent': payment_intent,
            'metadata': {
                'user_id': user_id, 'kind': 'credits',
                'credits': str(credits),
            },
        }}},
    )


def _refund_event(payment_intent: str = 'pi_x') -> NormalizedEvent:
    return NormalizedEvent(
        provider='stripe',
        external_event_id='evt_refund',
        event_type='charge.refunded',
        kind='charge_refunded',
        subject_ref=None,
        payload={'data': {'object': {
            'id': 'ch_x', 'object': 'charge',
            'payment_intent': payment_intent,
        }}},
    )


class RefundServiceTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='refundee@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        # Buy 500 credits → wallet = 500.
        CreditPurchaseService().credit_wallet_from_event(
            _credit_purchase_event(user_id=str(self.user.pk)),
        )

    def test_refund_marks_purchase_and_decrements_wallet(self) -> None:
        purchase = RefundService().handle(_refund_event(payment_intent='pi_x'))

        self.assertIsNotNone(purchase)
        self.assertEqual(purchase.status, CreditPurchaseStatus.REFUNDED)
        self.subject.wallet.refresh_from_db()
        self.assertEqual(self.subject.wallet.purchased_balance, 0)

    def test_refund_replay_is_idempotent(self) -> None:
        RefundService().handle(_refund_event(payment_intent='pi_x'))
        RefundService().handle(_refund_event(payment_intent='pi_x'))

        self.subject.wallet.refresh_from_db()
        self.assertEqual(self.subject.wallet.purchased_balance, 0)
        self.assertEqual(
            CreditPurchase.objects.filter(status=CreditPurchaseStatus.REFUNDED).count(),
            1,
        )

    def test_refund_clamps_wallet_at_zero_when_balance_below_credits(self) -> None:
        # Spend down to 200 before the refund lands.
        wallet = self.subject.wallet
        wallet.purchased_balance = 200
        wallet.save()

        RefundService().handle(_refund_event(payment_intent='pi_x'))

        wallet.refresh_from_db()
        self.assertEqual(wallet.purchased_balance, 0)

    def test_refund_with_no_matching_credit_purchase_is_ignored(self) -> None:
        # Subscription refund — no CreditPurchase exists for pi_other.
        purchase = RefundService().handle(_refund_event(payment_intent='pi_other'))
        self.assertIsNone(purchase)

        # Wallet untouched.
        self.subject.wallet.refresh_from_db()
        self.assertEqual(self.subject.wallet.purchased_balance, 500)
