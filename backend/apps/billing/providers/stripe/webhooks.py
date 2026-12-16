"""`StripeWebhooks` — Stripe's events, in the dispatcher's terms."""

from __future__ import annotations

import stripe
from django.conf import settings

from apps.billing.providers.base import EventKind, EventRef, NormalizedEvent, SignatureError, SubjectRef
from apps.billing.providers.checkout_kind import CheckoutKind

__all__ = ['StripeWebhooks']

# Stripe event type → canonical EventKind. Anything not listed maps to
# `'unknown'` and the dispatcher logs + ignores.
_EVENT_KIND: dict[str, EventKind] = {
    'customer.subscription.created': 'subscription_updated',
    'customer.subscription.updated': 'subscription_updated',
    'customer.subscription.deleted': 'subscription_updated',
    'invoice.paid': 'invoice_paid',
    # Mirrored as an invoice as soon as it is final.
    'invoice.finalized': 'invoice_paid',
    'invoice.payment_failed': 'invoice_payment_failed',
    'payment_method.attached': 'payment_method_attached',
    'payment_method.detached': 'payment_method_detached',
    'charge.refunded': 'charge_refunded',
}

# A paid one-off Checkout (`mode='payment'`), by what it paid for.
_PAYMENT_KIND: dict[str, EventKind] = {
    CheckoutKind.EXTRA_TRIALS: 'checkout_completed_extra_trials',
    CheckoutKind.PLAN_CHANGE: 'checkout_completed_subscription',
}


class StripeWebhooks:
    def verify_webhook(self, payload: bytes, headers: dict) -> dict:
        signature = headers.get('Stripe-Signature') or headers.get('HTTP_STRIPE_SIGNATURE') or ''
        secret = settings.STRIPE_WEBHOOK_SECRET
        if not secret:
            raise SignatureError('STRIPE_WEBHOOK_SECRET not configured')
        try:
            return stripe.Webhook.construct_event(payload, signature, secret)
        except (ValueError, stripe.SignatureVerificationError) as exc:
            raise SignatureError(str(exc)) from exc

    def event_ref(self, raw_event: dict) -> EventRef:
        return EventRef(id=raw_event.get('id') or '', type=raw_event.get('type') or '')

    def parse_event(self, raw_event: dict) -> NormalizedEvent:
        ref = self.event_ref(raw_event)
        return NormalizedEvent(
            provider=self.slug,
            external_event_id=ref.id,
            event_type=ref.type,
            kind=self._kind_for(ref.type, raw_event),
            subject_ref=self._subject_ref(raw_event),
            payload=raw_event,
        )

    @staticmethod
    def _kind_for(event_type: str, raw_event: dict) -> EventKind:
        if event_type != 'checkout.session.completed':
            return _EVENT_KIND.get(event_type, 'unknown')
        session = raw_event.get('data', {}).get('object', {}) or {}
        if session.get('mode') == 'subscription':
            return 'checkout_completed_subscription'
        if session.get('mode') == 'payment':
            kind = (session.get('metadata') or {}).get('kind')
            return _PAYMENT_KIND.get(kind, 'checkout_completed_credits')
        return 'unknown'

    @staticmethod
    def _subject_ref(raw_event: dict) -> SubjectRef | None:
        metadata = (raw_event.get('data', {}).get('object', {}) or {}).get('metadata') or {}
        if metadata.get('org_id'):
            return SubjectRef(kind='organization', id=str(metadata['org_id']))
        # Customers made before workspaces carry `user_id`; `from_ref`
        # finds the user's personal workspace.
        if metadata.get('user_id'):
            return SubjectRef(kind='user', id=str(metadata['user_id']))
        return None
