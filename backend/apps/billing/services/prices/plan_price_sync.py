"""`PlanPriceSync` — our plan prices, made to exist at each vendor.

Every configured provider that offers `PriceSync` and can price from the
price's currency gets a vendor price for it. A changed amount publishes
a new vendor price and retires the old one; nothing is edited at the
vendor, so a subscription keeps the price it signed up on until renewal.

A vendor that bundles seats into the plan's amount gets no seat price of
its own: `SeatBundlePrices` makes one vendor price per seat count on
first use, and a change to either price retires those bundles here.
"""

from __future__ import annotations

import logging

from django.db import transaction

from apps.billing.defaults import ONE_OFF_SEAT_KINDS
from apps.billing.enums import PriceInterval, PriceKind
from apps.billing.exceptions import PriceNotPublished, PriceSyncFailed
from apps.billing.models import PlanPrice, ProviderPrice
from apps.billing.providers import PriceRequest, PriceSync, available_providers, provider_class

logger = logging.getLogger(__name__)

__all__ = ['PlanPriceSync']


class PlanPriceSync:
    #: Checkout's interval words, and the catalog's own.
    INTERVALS = {
        'monthly': PriceInterval.MONTH, 'annual': PriceInterval.YEAR,
        PriceInterval.MONTH: PriceInterval.MONTH, PriceInterval.YEAR: PriceInterval.YEAR,
    }

    def sync(self, plan_price: PlanPrice) -> list[ProviderPrice]:
        """Bring every vendor in line with one price; the new rows."""
        published: list[ProviderPrice] = []
        if not self._is_recurring(plan_price):
            # A one-off extra seat is priced at checkout, not published.
            return published
        for provider_cls in self._providers_for(plan_price.currency):
            provider = provider_cls()
            if provider.BUNDLES_SEATS and plan_price.kind == PriceKind.EXTRA_SEAT:
                self._retire_bundles(provider, self.plan_price_beside(plan_price))
                continue
            created = self._sync_one(provider, plan_price)
            if created is not None:
                published.append(created)
        return published

    def sync_all(self) -> list[ProviderPrice]:
        published: list[ProviderPrice] = []
        for plan_price in PlanPrice.objects.select_related('plan'):
            published += self.sync(plan_price)
        return published

    def active_external_id(self, *, plan_slug: str, interval: str, provider: str, kind: str = PriceKind.PLAN) -> str:
        """The vendor price a new checkout for the plan (or its extra
        seat) uses."""
        return self.active_row(plan_slug=plan_slug, interval=interval, provider=provider, kind=kind).external_id

    def active_row(self, *, plan_slug: str, interval: str, provider: str, kind: str = PriceKind.PLAN) -> ProviderPrice:
        currencies = [code.lower() for code in provider_class(provider).PRICE_CURRENCIES]
        row = ProviderPrice.objects.select_related('plan_price__plan').filter(
            active=True, provider=provider, extra_seats=0, plan_price__plan__slug=plan_slug, plan_price__kind=kind,
            plan_price__interval=self.INTERVALS.get(interval, interval), plan_price__currency__in=currencies,
        ).first()
        if row is None:
            raise PriceNotPublished(f'{provider} has no {interval} price for {plan_slug!r}.')
        return row

    @staticmethod
    def plan_price_beside(plan_price: PlanPrice) -> PlanPrice | None:
        """The plan's own price beside an extra seat's, or the reverse:
        same plan, currency and interval."""
        other = PriceKind.PLAN if plan_price.kind == PriceKind.EXTRA_SEAT else PriceKind.EXTRA_SEAT
        return PlanPrice.objects.filter(
            plan_id=plan_price.plan_id, currency=plan_price.currency, interval=plan_price.interval, kind=other,
        ).first()

    @staticmethod
    def _is_recurring(plan_price: PlanPrice) -> bool:
        return plan_price.kind == PriceKind.PLAN or plan_price.plan.workspace_kind not in ONE_OFF_SEAT_KINDS

    @staticmethod
    def charge_per_interval(plan_price: PlanPrice) -> int:
        """What the vendor charges each billing interval. A yearly price is
        stored as its monthly equivalent, so the vendor bills twelve of it."""
        months = 12 if plan_price.interval == PriceInterval.YEAR else 1
        return plan_price.amount_minor * months

    @staticmethod
    def _providers_for(currency: str) -> list[type]:
        return [
            cls for cls in available_providers()
            if PriceSync.offered_by(cls) and currency.upper() in cls.PRICE_CURRENCIES
        ]

    def _sync_one(self, provider, plan_price: PlanPrice) -> ProviderPrice | None:
        current = ProviderPrice.objects.filter(
            plan_price=plan_price, provider=provider.slug, extra_seats=0, active=True,
        ).first()
        request = PriceRequest(
            plan_slug=plan_price.plan.slug, plan_name=plan_price.plan.name,
            currency=plan_price.currency.upper(), interval=plan_price.interval,
            amount_minor=self.charge_per_interval(plan_price), kind=plan_price.kind,
        )
        if request.amount_minor <= 0:
            self._deactivate(provider, current)
            self._retire_bundles(provider, plan_price)
            return None
        if current is not None and current.amount_minor == provider.vendor_amount(request):
            return None
        created = self.publish(provider, plan_price, request, replacing=current)
        self._retire_bundles(provider, plan_price)
        return created

    def publish(
        self, provider, plan_price: PlanPrice, request: PriceRequest, *, replacing: ProviderPrice | None = None,
    ) -> ProviderPrice:
        """Make `request` at the vendor and record it as the active price,
        in place of `replacing`."""
        try:
            external_id = provider.publish_price(request)
        except Exception as exc:
            logger.exception('price sync: %s refused %s', provider.slug, plan_price)
            raise PriceSyncFailed(
                f"{provider.name} didn't accept the {plan_price.plan.name} price, so it wasn't changed. "
                'Try again in a minute.',
            ) from exc
        with transaction.atomic():
            if replacing is not None:
                replacing.active = False
                replacing.save(update_fields=['active', 'updated_at'])
            created = ProviderPrice.objects.create(
                plan_price=plan_price, provider=provider.slug, external_id=external_id,
                amount_minor=provider.vendor_amount(request), catalog_amount_minor=request.amount_minor,
                extra_seats=request.extra_seats,
            )
        if replacing is not None:
            self._retire(provider, replacing.external_id)
        return created

    def _retire_bundles(self, provider, plan_price: PlanPrice | None) -> None:
        """A changed plan or seat price makes every seat bundle of the plan
        stale; the next one asked for is made at the new amount."""
        if plan_price is None or not provider.BUNDLES_SEATS:
            return
        for bundle in ProviderPrice.objects.filter(
            plan_price=plan_price, provider=provider.slug, active=True, extra_seats__gt=0,
        ):
            self._deactivate(provider, bundle)

    def _deactivate(self, provider, current: ProviderPrice | None) -> None:
        if current is None:
            return
        current.active = False
        current.save(update_fields=['active', 'updated_at'])
        self._retire(provider, current.external_id)

    @staticmethod
    def _retire(provider, external_id: str) -> None:
        """Best effort: the new price is already live, and a vendor price
        left active only means it could still be picked by hand there."""
        try:
            provider.retire_price(external_id)
        except Exception:
            logger.warning('price sync: %s could not retire %s', provider.slug, external_id, exc_info=True)
