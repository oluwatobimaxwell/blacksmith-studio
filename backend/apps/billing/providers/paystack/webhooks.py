"""`PaystackWebhooks` — what Paystack tells us, in the dispatcher's terms.

**Trust.** Paystack signs the body: `x-paystack-signature` is a hex
HMAC-SHA512 keyed with the secret key, over the bytes as they arrived.

**What each event becomes.**
- `charge.success` for a payment we started is re-queried, then read by
  its `metadata.kind`: credits, a subscription's first payment or a paid
  plan change, or trials. A renewal's charge carries the plan and is left
  to its invoice.
- `subscription.*` re-reads the subscription, for a code a workspace
  holds; a code it no longer holds was swapped away and is dropped.
- `invoice.update` and `invoice.payment_failed` become a paid or failed
  invoice, which also re-reads the subscription: Paystack sends nothing
  else when a renewal moves the period or puts it in arrears.
"""

from __future__ import annotations

import hashlib
import hmac
import logging

from django.conf import settings

from apps.billing.providers.base import EventRef, NormalizedEvent, SignatureError, SubjectRef
from apps.billing.providers.checkout_kind import CheckoutKind
from apps.billing.providers.paystack.constants import STARTS_SUBSCRIPTION
from apps.billing.providers.paystack.shapes import PaystackShapes

logger = logging.getLogger(__name__)

__all__ = ['PaystackWebhooks']

_INVOICE_EVENTS = frozenset({'invoice.update', 'invoice.payment_failed'})


class PaystackWebhooks:
    def verify_webhook(self, payload: bytes, headers: dict) -> dict:
        """Signed over the bytes as they arrived: re-serializing the parsed
        JSON first would change the digest for any body whose key order or
        spacing differs from ours, so parsing happens after the comparison.
        Keyed with the secret key rather than a separate webhook secret."""
        key = settings.PAYSTACK_SECRET_KEY
        if not key:
            raise SignatureError('PAYSTACK_SECRET_KEY not configured')
        sent = headers.get('x-paystack-signature') or ''
        expected = hmac.new(key.encode(), payload or b'', hashlib.sha512).hexdigest()
        if not hmac.compare_digest(sent, expected):
            raise SignatureError('x-paystack-signature did not match')
        try:
            return self.parse_body(payload)
        except ValueError as exc:
            raise SignatureError(f'Webhook body was not JSON: {exc}') from exc

    def event_ref(self, raw_event: dict) -> EventRef:
        """Keyed on what the event is about and the state it reports, so an
        invoice that fails and is later paid is two events, not a replay."""
        event_type = raw_event.get('event') or ''
        data = raw_event.get('data') or {}
        about = data.get('invoice_code') if event_type.startswith('invoice.') else (
            data.get('subscription_code') if event_type.startswith('subscription.') else None
        )
        if about is None:
            return super().event_ref(raw_event)
        return EventRef(id=f'{event_type}:{about}:{data.get("status") or ""}' if about else '', type=event_type)

    def parse_event(self, raw_event: dict) -> NormalizedEvent:
        ref = self.event_ref(raw_event)
        data = raw_event.get('data') or {}
        if ref.type == 'charge.success':
            return self._charge_event(ref, raw_event, data)
        if ref.type.startswith('subscription.'):
            return self._subscription_event(ref, raw_event, data)
        if ref.type in _INVOICE_EVENTS:
            return self._invoice_event(ref, raw_event, data)
        return self.unknown_event(ref, raw_event)

    def _charge_event(self, ref: EventRef, raw_event: dict, data: dict) -> NormalizedEvent:
        if data.get('plan'):
            return self.unknown_event(ref, raw_event)
        reference = data.get('reference')
        if not reference:
            logger.warning('Paystack charge.success carried no reference')
            return self.unknown_event(ref, raw_event)
        verified = self.verify_transaction(reference, data.get('id'))
        if verified is None:
            return self.unknown_event(ref, raw_event)
        meta = self.metadata_of(verified)
        kind = meta.get('kind')
        if kind == CheckoutKind.CREDITS:
            return self.credit_event_from(ref, raw_event, verified)
        if kind in STARTS_SUBSCRIPTION:
            return self._paid_checkout(ref, 'checkout_completed_subscription', meta, self._checkout_session(verified, meta))
        if kind == CheckoutKind.EXTRA_TRIALS:
            session = {'id': reference, 'metadata': meta, 'amount_total': int(meta.get('usd_cents') or 0)}
            return self._paid_checkout(ref, 'checkout_completed_extra_trials', meta, session)
        return self.unknown_event(ref, raw_event)

    def _subscription_event(self, ref: EventRef, raw_event: dict, data: dict) -> NormalizedEvent:
        held = self._holder(data.get('subscription_code'))
        if held is None:
            return self.unknown_event(ref, raw_event)
        return self._about(ref, 'subscription_updated', held, {
            'data': {'object': self.retrieve_subscription(held.provider_subscription_id)},
        })

    def _invoice_event(self, ref: EventRef, raw_event: dict, data: dict) -> NormalizedEvent:
        held = self._holder((data.get('subscription') or {}).get('subscription_code'))
        if held is None:
            return self.unknown_event(ref, raw_event)
        paid = bool(data.get('paid')) or data.get('status') == 'success'
        if ref.type == 'invoice.update' and paid:
            kind = 'invoice_paid'
        elif ref.type == 'invoice.payment_failed' or data.get('status') == 'failed':
            kind = 'invoice_payment_failed'
        else:
            return self.unknown_event(ref, raw_event)
        price = held.provider_price
        usd_cents = (
            price.catalog_amount_minor if price is not None else self._catalog_cents(int(data.get('amount') or 0))
        )
        description = data.get('description') or (price.plan_price.plan.name if price is not None else 'Subscription')
        return self._about(ref, kind, held, PaystackShapes.invoice(data, usd_cents=usd_cents, description=description))

    def _holder(self, code: str | None):
        from apps.billing.models import Subscription

        if not code:
            return None
        return (
            Subscription.objects.select_related('provider_price__plan_price__plan')
            .filter(provider=self.slug, provider_subscription_id=code).first()
        )

    @staticmethod
    def _checkout_session(verified: dict, meta: dict) -> dict:
        """A paid first payment, in the shape `subscription_from_checkout`
        and the trial records read."""
        customer = verified.get('customer') or {}
        authorization = verified.get('authorization') or {}
        return {
            'id': verified.get('reference') or '',
            'payment_status': 'paid',
            'metadata': meta,
            'customer': customer.get('customer_code') or '',
            'customer_id': customer.get('id'),
            'authorization_code': authorization.get('authorization_code') if authorization.get('reusable') else '',
            'paid_invoice': PaystackShapes.payment_invoice(verified, meta),
        }

    def _paid_checkout(self, ref: EventRef, kind: str, meta: dict, session: dict) -> NormalizedEvent:
        org_id = meta.get('org_id')
        return NormalizedEvent(
            provider=self.slug, external_event_id=ref.id, event_type=ref.type, kind=kind,
            subject_ref=SubjectRef(kind='organization', id=str(org_id)) if org_id else None,
            payload={'data': {'object': session}},
        )

    def _about(self, ref: EventRef, kind: str, held, payload: dict) -> NormalizedEvent:
        return NormalizedEvent(
            provider=self.slug, external_event_id=ref.id, event_type=ref.type, kind=kind,
            subject_ref=SubjectRef(kind='organization', id=str(held.organization_id)), payload=payload,
        )
