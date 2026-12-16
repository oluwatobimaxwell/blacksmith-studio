"""`ExtraTrials`: trials a hiring workspace buys beyond its plan's, for the billing month it buys them in."""

from __future__ import annotations

from django.db import transaction

from apps.billing.exceptions import ExtraSeatsRefused
from apps.billing.models import ExtraTrialPurchase
from apps.billing.providers import SeatBilling
from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.seats.extra_seats import ExtraSeats
from apps.billing.services.seats.seat_sale import SeatSale
from apps.billing.services.seats.seat_usage import SeatUsage
from apps.billing.services.subjects.billing_subject_service import BillingSubjectService

__all__ = ['ExtraTrials']


class ExtraTrials:
    def checkout(self, organization, quantity: int, *, success_url: str, cancel_url: str) -> str:
        """A URL to pay for `quantity` extra trials this billing month."""
        sale = SeatSale.open_to(organization)
        if not ExtraSeats.is_one_off(organization):
            raise ExtraSeatsRefused('Add seats to your plan instead.')
        return self.session(sale, quantity, success_url=success_url, cancel_url=cancel_url)

    @staticmethod
    def session(sale: SeatSale, quantity: int, *, success_url: str, cancel_url: str) -> str:
        """A URL to pay for `quantity` extra trials at the sale's plan's price."""
        return SeatBilling.for_subscription(sale.subject.subscription).create_extra_trials_session(
            subject=sale.subject, quantity=quantity, total_usd_cents=sale.plan.extra_seat_price_usd_cents * quantity,
            success_url=success_url, cancel_url=cancel_url,
        )

    def record(self, event: NormalizedEvent) -> ExtraTrialPurchase:
        """The trials a paid checkout bought, once however often the
        webhook comes."""
        quantity = self._bought(event, 'quantity')
        if quantity <= 0:
            raise ValueError('Extra-trials checkout session missing quantity metadata.')
        organization = BillingSubjectService().from_ref(event.subject_ref).organization
        return self._record(event, organization, quantity, int(event.object.get('amount_total') or 0))

    def record_with_plan(self, event: NormalizedEvent) -> ExtraTrialPurchase | None:
        """The trials bought alongside a plan at checkout, once however
        often the webhook comes. None when the checkout bought none."""
        quantity = self._bought(event, 'extra_trials')
        if quantity <= 0:
            return None
        organization = BillingSubjectService().from_ref(event.subject_ref).organization
        plan = SeatUsage().plan_for(organization)
        return self._record(event, organization, quantity, quantity * (plan.extra_seat_price_usd_cents if plan else 0))

    @staticmethod
    def _bought(event: NormalizedEvent, key: str) -> int:
        if not event.object.get('id'):
            raise ValueError('Checkout session missing id.')
        return int((event.object.get('metadata') or {}).get(key) or 0)

    @staticmethod
    @transaction.atomic
    def _record(event: NormalizedEvent, organization, quantity: int, amount_cents: int) -> ExtraTrialPurchase:
        usage = SeatUsage()
        plan = usage.plan_for(organization)
        purchase, _ = ExtraTrialPurchase.objects.get_or_create(
            provider=event.provider,
            provider_checkout_session_id=event.object['id'],
            defaults={
                'organization': organization,
                'quantity': quantity,
                'credits_added': quantity * (plan.extra_seat_credits if plan else 0),
                'amount_paid_cents': amount_cents,
                'month_start': usage.month_start(organization),
            },
        )
        return purchase
