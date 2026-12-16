"""`CreditPurchaseService.credit_wallet_from_event` — atomic wallet
increment + idempotent replay via the
`(provider, provider_checkout_session_id)` unique constraint."""

from __future__ import annotations

from django.test import TestCase

from apps.billing.models import CreditPurchase
from apps.billing.providers.base import NormalizedEvent, SubjectRef
from apps.billing.services import BillingSubjectService, CreditPurchaseService
from apps.billing.__tests__.factories import make_user


def _credit_event(user_id: str, credits: int = 1000, session_id: str = 'cs_x') -> NormalizedEvent:
    # 1000 credits × $0.005 = $5 = 500 cents at the universal topup rate.
    amount_cents = max(1, -(-credits * 5_000 // 10_000))
    return NormalizedEvent(
        provider='stripe',
        external_event_id='evt_credit',
        event_type='checkout.session.completed',
        kind='checkout_completed_credits',
        subject_ref=SubjectRef(kind='user', id=user_id),
        payload={'data': {'object': {
            'id': session_id, 'object': 'checkout.session', 'mode': 'payment',
            'amount_total': amount_cents,
            'payment_intent': 'pi_x',
            'metadata': {
                'user_id': user_id, 'kind': 'credits',
                'credits': str(credits),
            },
        }}},
    )


class CreditPurchaseServiceTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='buyer@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)

    def test_credits_wallet_and_records_purchase(self) -> None:
        event = _credit_event(str(self.user.pk), credits=1000)
        purchase = CreditPurchaseService().credit_wallet_from_event(event)

        self.assertEqual(purchase.credits_added, 1000)
        # 1000 credits × $0.005 = $5 = 500 cents
        self.assertEqual(purchase.amount_paid_cents, 500)
        self.assertEqual(purchase.provider, 'stripe')
        self.assertEqual(purchase.organization, self.subject.organization)
        self.assertEqual(purchase.status, 'succeeded')

        self.subject.wallet.refresh_from_db()
        self.assertEqual(self.subject.wallet.purchased_balance, 1000)

    def test_replay_does_not_double_credit(self) -> None:
        event = _credit_event(str(self.user.pk), credits=1000, session_id='cs_replay')
        CreditPurchaseService().credit_wallet_from_event(event)
        # Webhook replay — same session id.
        CreditPurchaseService().credit_wallet_from_event(event)

        self.subject.wallet.refresh_from_db()
        self.assertEqual(self.subject.wallet.purchased_balance, 1000)
        self.assertEqual(
            CreditPurchase.objects.filter(provider_checkout_session_id='cs_replay').count(),
            1,
        )

    def test_distinct_sessions_sum(self) -> None:
        CreditPurchaseService().credit_wallet_from_event(
            _credit_event(str(self.user.pk), credits=100, session_id='cs_a'),
        )
        CreditPurchaseService().credit_wallet_from_event(
            _credit_event(str(self.user.pk), credits=200, session_id='cs_b'),
        )

        self.subject.wallet.refresh_from_db()
        self.assertEqual(self.subject.wallet.purchased_balance, 300)

    def test_session_without_credits_metadata_raises(self) -> None:
        bad = _credit_event(str(self.user.pk), credits=1000)
        bad.payload['data']['object']['metadata']['credits'] = '0'
        with self.assertRaises(ValueError):
            CreditPurchaseService().credit_wallet_from_event(bad)
