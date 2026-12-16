"""`PaystackVendorSubscriptions` — subscriptions at Paystack, one call each.

Paystack can't move a subscription to another plan. Every change is a
swap: the old one is disabled and a new one starts on the saved card,
dated to the old one's next payment so the renewal date holds. The old
one is disabled first: should the new one then fail, the old one is
enabled again, where the other order risks charging both at renewal.
"""

from __future__ import annotations

import logging
from datetime import datetime

from django.utils import timezone

from apps.billing.providers.base import NormalizedEvent, SubjectRef
from apps.billing.providers.paystack.shapes import PaystackShapes

logger = logging.getLogger(__name__)

__all__ = ['PaystackVendorSubscriptions']


class PaystackVendorSubscriptions:
    def retrieve_subscription(self, subscription_id: str) -> dict:
        return self._canonical(self._vendor_subscription(subscription_id))

    def _vendor_subscription(self, code: str) -> dict:
        return self.get(f'/subscription/{code}').get('data') or {}

    def _canonical(self, vendor: dict) -> dict:
        from apps.billing.models import ProviderPrice, Subscription

        code = vendor.get('subscription_code') or ''
        plan_code = (vendor.get('plan') or {}).get('plan_code') or ''
        price = (
            ProviderPrice.objects.select_related('plan_price__plan')
            .filter(provider=self.slug, external_id=plan_code).first()
        )
        held = Subscription.objects.filter(provider=self.slug, provider_subscription_id=code).first()
        return PaystackShapes.subscription(
            vendor,
            plan_slug=price.plan_price.plan.slug if price else None,
            extra_seats=price.extra_seats if price else 0,
            known_period_end=held.current_period_end if held else None,
            now=timezone.now(),
        )

    def _start(self, *, org_id: str, customer_id, customer_code: str, plan_code: str, authorization: str,
               start_date: datetime) -> str:
        """Start the subscription a first payment paid for, once: a replayed
        webhook finds the one it started before."""
        existing = self._started_before(org_id=org_id, customer_id=customer_id, plan_code=plan_code)
        if existing:
            return existing
        return self._create(customer_code=customer_code, plan_code=plan_code, authorization=authorization,
                            start_date=start_date)

    def _started_before(self, *, org_id: str, customer_id, plan_code: str) -> str:
        from apps.billing.models import Subscription

        if not customer_id:
            return ''
        listed = self.get(f'/subscription?customer={customer_id}&perPage=100').get('data') or []
        for vendor in listed:
            code = vendor.get('subscription_code') or ''
            if (vendor.get('plan') or {}).get('plan_code') != plan_code or vendor.get('status') != 'active':
                continue
            held_elsewhere = (
                Subscription.objects.filter(provider=self.slug, provider_subscription_id=code)
                .exclude(organization_id=org_id).exists()
            )
            if not held_elsewhere:
                return code
        return ''

    def _create(self, *, customer_code: str, plan_code: str, authorization: str, start_date: datetime) -> str:
        payload = self.post('/subscription', {
            'customer': customer_code,
            'plan': plan_code,
            'authorization': authorization,
            'start_date': start_date.isoformat(),
        })
        code = (payload.get('data') or {}).get('subscription_code') or ''
        if not code:
            raise self.ERROR('Paystack created no subscription code')
        return code

    def _disable(self, vendor: dict) -> None:
        self.post('/subscription/disable', {'code': vendor['subscription_code'], 'token': vendor.get('email_token') or ''})

    def _enable(self, vendor: dict) -> None:
        self.post('/subscription/enable', {'code': vendor['subscription_code'], 'token': vendor.get('email_token') or ''})

    def _swap(self, old: dict, *, plan_code: str, start_date: datetime,
              customer_code: str = '', authorization: str = '') -> dict:
        """Replace subscription `old` with one on `plan_code`, first charged
        on `start_date`; on the same card unless given another."""
        customer_code = customer_code or (old.get('customer') or {}).get('customer_code') or ''
        authorization = authorization or (old.get('authorization') or {}).get('authorization_code') or ''
        self._disable(old)
        try:
            code = self._create(customer_code=customer_code, plan_code=plan_code, authorization=authorization,
                                start_date=start_date)
        except Exception:
            logger.exception('paystack: could not replace %s; enabling it again', old.get('subscription_code'))
            self._enable(old)
            raise
        return self.retrieve_subscription(code)

    def _record(self, subject, canonical: dict) -> None:
        """Write a subscription we changed ourselves. Paystack's own events
        about the swap name the old code or arrive before this, and are
        dropped or overwritten."""
        from apps.billing.services.subscriptions.subscription_sync_service import SubscriptionSyncService

        SubscriptionSyncService().sync_from_provider_event(NormalizedEvent(
            provider=self.slug, external_event_id='', event_type='swap', kind='subscription_updated',
            subject_ref=SubjectRef(kind='organization', id=str(subject.organization.pk)),
            payload={'data': {'object': canonical}},
        ))
