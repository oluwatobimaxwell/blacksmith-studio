from __future__ import annotations

import stripe

from utils.money import Currencies

from apps.billing.providers.capabilities import PriceRequest

__all__ = ['StripePrices']


class StripePrices:
    """Plan prices as Stripe prices, one product per plan (and its seat)."""

    PRICE_CURRENCIES = frozenset({Currencies.catalog().code})

    #: Stripe product ids are ours to choose; one per plan keeps every
    #: price of a plan under it instead of a new product per change.
    PRODUCT_ID_PREFIX = 'blacksmith-plan-'

    def _create_price(self, request: PriceRequest) -> str:
        price = stripe.Price.create(
            product=self._product_for(request),
            currency=request.currency.lower(),
            unit_amount=request.amount_minor,
            recurring={'interval': request.interval},
            metadata={'plan_slug': request.plan_slug, 'interval': request.interval, 'kind': request.kind},
        )
        return price['id']

    def _retire_price(self, external_id: str) -> None:
        stripe.Price.modify(external_id, active=False)

    def _product_for(self, request: PriceRequest) -> str:
        seat = request.kind == 'extra_seat'
        product_id = f"{self.PRODUCT_ID_PREFIX}{request.plan_slug}{'-extra-seat' if seat else ''}"
        try:
            stripe.Product.retrieve(product_id)
        except stripe.InvalidRequestError:
            name = f'{request.plan_name}: extra seat' if seat else request.plan_name
            stripe.Product.create(id=product_id, name=name, metadata={'plan_slug': request.plan_slug, 'kind': request.kind})
        return product_id

    def _price_id_for(self, plan_slug: str, interval: str, kind: str = 'plan') -> str:
        """The active Stripe price for the plan (or its extra seat),
        published by `PlanPriceSync` when the price was saved."""
        from apps.billing.services.prices.plan_price_sync import PlanPriceSync

        return PlanPriceSync().active_external_id(plan_slug=plan_slug, interval=interval, provider=self.slug, kind=kind)
