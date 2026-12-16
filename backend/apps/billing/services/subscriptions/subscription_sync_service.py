"""`SubscriptionSyncService`: writes what a vendor says of a subscription onto ours, its row held so that
webhooks arriving together take turns."""

from __future__ import annotations

from django.db import transaction

from apps.billing.defaults import ONE_OFF_SEAT_KINDS
from apps.billing.enums import SubscriptionStatus
from apps.billing.models import Subscription
from apps.billing.providers import SubscriptionBilling, provider_class, registered_providers
from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.seats.seat_usage import SeatUsage
from apps.billing.services.subjects.billing_subject import BillingSubject
from apps.billing.services.subjects.billing_subject_service import BillingSubjectService
from apps.billing.services.subscriptions.free_plan import FreePlan
from apps.billing.services.subscriptions.vendor_subscription import VendorSubscription
from apps.billing.utils import from_timestamp

__all__ = ['SubscriptionSyncService']


class SubscriptionSyncService:
    def sync_from_provider_event(self, event: NormalizedEvent) -> Subscription | None:
        data = self._subscription_in(event)
        if data is None:
            return None
        vendor = VendorSubscription(provider=event.provider, data=data)
        return self._apply(vendor, BillingSubjectService().from_ref(event.subject_ref or vendor.subject_ref))

    def refresh(self, subscription: Subscription) -> Subscription | None:
        """Read the vendor subscription again and write what it says now."""
        if not subscription.provider_subscription_id:
            return None
        return self._apply(
            self._read(subscription), BillingSubjectService().for_organization(subscription.organization),
        )

    def refresh_unless_pushed(self, subscription: Subscription) -> None:
        """A payment landed or failed: re-read the subscription when its
        vendor won't send the change itself."""
        # A manual sale has no vendor to read.
        if subscription.provider not in registered_providers():
            return
        provider_cls = provider_class(subscription.provider)
        if SubscriptionBilling.offered_by(provider_cls) and not provider_cls.PUSHES_SUBSCRIPTION_CHANGES:
            self.refresh(subscription)

    @transaction.atomic
    def credit_paid_seats(self, subscription: Subscription) -> None:
        """A payment landed, so every seat the vendor subscription holds
        is paid for and brings its credits. Read from the vendor: a paid
        change's invoice can arrive before the update that adds its seats."""
        plan = SeatUsage().plan_for(subscription.organization)
        if plan is None or not plan.sells_extra_seats or subscription.organization.kind in ONE_OFF_SEAT_KINDS:
            return
        if not subscription.provider_subscription_id:
            return
        vendor = self._read(subscription)
        sub = Subscription.objects.select_for_update().get(pk=subscription.pk)
        if vendor.items:
            sub.set_extra_seats(vendor.extra_seats)
        sub.mark_seats_paid()
        sub.save(update_fields=['extra_seats', 'paid_extra_seats', 'updated_at'])

    @staticmethod
    def _read(subscription: Subscription) -> VendorSubscription:
        return VendorSubscription(
            provider=subscription.provider,
            data=SubscriptionBilling.for_slug(subscription.provider).retrieve_subscription(
                subscription.provider_subscription_id,
            ),
        )

    @staticmethod
    def _subscription_in(event: NormalizedEvent) -> dict | None:
        if event.kind == 'subscription_updated':
            return event.object
        if event.kind == 'checkout_completed_subscription':
            return SubscriptionBilling.for_slug(event.provider).subscription_from_checkout(event.object)
        return None

    @transaction.atomic
    def _apply(self, vendor: VendorSubscription, subject: BillingSubject) -> Subscription:
        sub = Subscription.objects.get_for_subject(subject, lock=True)
        was_canceled = sub.status == SubscriptionStatus.CANCELED

        sub.plan_slug = vendor.plan_slug or sub.plan_slug
        sub.status = vendor.status
        # Kept when the vendor stops saying, as a cancelled one may.
        sub.current_period_start = from_timestamp(vendor.data.get('current_period_start')) or sub.current_period_start
        sub.current_period_end = from_timestamp(vendor.data.get('current_period_end')) or sub.current_period_end
        sub.cancel_at_period_end = vendor.cancel_at_period_end
        sub.trial_end = from_timestamp(vendor.data.get('trial_end'))
        sub.provider = vendor.provider
        sub.provider_subscription_id = vendor.id
        sub.provider_customer_id = vendor.customer_id or sub.provider_customer_id
        sub.provider_price = vendor.provider_price or sub.provider_price
        if vendor.items:
            sub.set_extra_seats(vendor.extra_seats)
        sub.save()

        if sub.status == SubscriptionStatus.CANCELED:
            self._end(sub, already_told=was_canceled)
        return sub

    @staticmethod
    def _end(sub: Subscription, *, already_told: bool) -> None:
        """A canceled subscription: its buyer is told, once, and a kind with
        a free plan goes back to it rather than ending with nothing."""
        if not already_told:
            from apps.billing.tasks import subscription_canceled_email

            subscription_canceled_email.delay(str(sub.pk))
        free_slug = FreePlan.slug_for(sub.organization)
        if free_slug:
            sub.move_to_free_plan(free_slug)
            sub.save()
