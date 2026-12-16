"""`SeatBundlePrices` — a plan with extra seats in one vendor price.

For a vendor that bundles seats (`PriceSync.BUNDLES_SEATS`): a workspace
on "School Starter + 12 learners" is on a vendor price made for that
total, made the first time anyone needs it and reused after. Its amount
is the plan's price plus each seat's, both off the catalog, so a stale
bundle (the rate or either price moved) is replaced rather than reused.
"""

from __future__ import annotations

import logging

from django.db import IntegrityError

from apps.billing.enums import PriceKind
from apps.billing.exceptions import PriceNotPublished
from apps.billing.models import ProviderPrice
from apps.billing.providers import PriceRequest, PriceSync
from apps.billing.services.prices.plan_price_sync import PlanPriceSync

logger = logging.getLogger(__name__)

__all__ = ['SeatBundlePrices']


class SeatBundlePrices:
    def __init__(self, price_sync: PlanPriceSync | None = None) -> None:
        self._sync = price_sync or PlanPriceSync()

    def price_for(self, *, plan_slug: str, interval: str, provider: str, extra_seats: int) -> ProviderPrice:
        """The active vendor price for the plan with `extra_seats` in it."""
        base = self._sync.active_row(plan_slug=plan_slug, interval=interval, provider=provider)
        if extra_seats <= 0:
            return base
        vendor = PriceSync.for_slug(provider)
        request = self._request(base, extra_seats)
        current = ProviderPrice.objects.filter(
            plan_price=base.plan_price, provider=provider, extra_seats=extra_seats, active=True,
        ).first()
        if current is not None and current.amount_minor == vendor.vendor_amount(request):
            return current
        try:
            return self._sync.publish(vendor, base.plan_price, request, replacing=current)
        except IntegrityError:
            # Someone else made the same bundle a moment ago.
            logger.info('seat bundle: %s +%s made concurrently; reusing it', plan_slug, extra_seats)
            return ProviderPrice.objects.get(
                plan_price=base.plan_price, provider=provider, extra_seats=extra_seats, active=True,
            )

    def catalog_amount(self, price: ProviderPrice) -> int:
        """What `price` should come to off today's catalog, in the
        catalog's minor units."""
        if price.extra_seats <= 0:
            return self._sync.charge_per_interval(price.plan_price)
        return self._request(price, price.extra_seats).amount_minor

    def successor(self, old: ProviderPrice) -> ProviderPrice | None:
        """The active price a subscription on retired `old` moves to: the
        same plan, interval and seats, at today's amount."""
        if old.extra_seats <= 0:
            return ProviderPrice.objects.filter(
                plan_price=old.plan_price, provider=old.provider, extra_seats=0, active=True,
            ).first()
        try:
            return self.price_for(
                plan_slug=old.plan_price.plan.slug, interval=old.plan_price.interval,
                provider=old.provider, extra_seats=old.extra_seats,
            )
        except PriceNotPublished:
            return None

    def _request(self, base: ProviderPrice, extra_seats: int) -> PriceRequest:
        plan_price = base.plan_price
        seat_price = self._sync.plan_price_beside(plan_price) if plan_price.kind == PriceKind.PLAN else None
        if seat_price is None:
            raise PriceNotPublished(f'{plan_price.plan.slug} has no {plan_price.interval} extra-seat price.')
        return PriceRequest(
            plan_slug=plan_price.plan.slug, plan_name=plan_price.plan.name,
            currency=plan_price.currency.upper(), interval=plan_price.interval,
            amount_minor=(
                self._sync.charge_per_interval(plan_price) + extra_seats * self._sync.charge_per_interval(seat_price)
            ),
            extra_seats=extra_seats,
        )
