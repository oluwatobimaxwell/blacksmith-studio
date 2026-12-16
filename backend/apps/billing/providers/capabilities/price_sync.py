from __future__ import annotations

import logging
from abc import abstractmethod
from typing import ClassVar

from apps.billing.providers.capabilities.capability import Capability
from apps.billing.providers.capabilities.capability_missing import CapabilityMissing
from apps.billing.providers.capabilities.price_request import PriceRequest

logger = logging.getLogger(__name__)

__all__ = ['PriceSync']


class PriceSync(Capability):
    """Plan prices made at the vendor from ours.

    A price is created, never edited: a changed amount is a new price,
    and the old one is retired once nothing new uses it. Subscriptions
    on the old price keep it until renewal, which is the price lock.
    A provider writes `_create_price` and `_retire_price`; the checks
    and the record of what happened live here.
    """

    LABEL = 'plan price sync'

    #: Catalog currencies this provider publishes a plan price from
    #: (ISO-4217, upper case).
    PRICE_CURRENCIES: ClassVar[frozenset[str]]

    #: Whether extra seats are part of the plan's amount, one vendor price
    #: per seat count, rather than a second line priced on its own.
    BUNDLES_SEATS: ClassVar[bool] = False

    def vendor_amount(self, request: PriceRequest) -> int:
        """What the vendor price charges, in the vendor's minor units."""
        return request.amount_minor

    def publish_price(self, request: PriceRequest) -> str:
        """Create the price at the vendor and return the vendor's id."""
        if request.amount_minor <= 0:
            raise ValueError(f'{request.plan_slug} has no amount to charge; a free plan has no vendor price.')
        if request.currency.upper() not in self.PRICE_CURRENCIES:
            raise CapabilityMissing(self.slug, f'plan prices in {request.currency.upper()}')
        external_id = self._create_price(request)
        if not external_id:
            raise ValueError(f'{self.slug} returned no id for {request.plan_slug} {request.interval}.')
        logger.info(
            '%s: published %s %s +%s seats %s %s as %s', self.slug, request.plan_slug,
            request.interval, request.extra_seats, request.amount_minor, request.currency, external_id,
        )
        return external_id

    def retire_price(self, external_id: str) -> None:
        """Stop new checkouts using a price. Existing subscriptions keep it."""
        if not external_id:
            return
        self._retire_price(external_id)
        logger.info('%s: retired price %s', self.slug, external_id)

    @abstractmethod
    def _create_price(self, request: PriceRequest) -> str:
        """Create the price at the vendor; return its id."""

    @abstractmethod
    def _retire_price(self, external_id: str) -> None:
        """Archive or deactivate the price at the vendor."""
