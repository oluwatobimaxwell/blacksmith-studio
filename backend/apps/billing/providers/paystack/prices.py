from __future__ import annotations

import logging

from utils.money import Currencies, Money

from apps.billing.providers.capabilities import PriceRequest
from apps.billing.providers.paystack.constants import CURRENCY, VENDOR_INTERVALS

logger = logging.getLogger(__name__)

__all__ = ['PaystackPrices']


class PaystackPrices:
    """Plan prices as Paystack plans, in kobo at the registry's naira rate.

    A Paystack plan holds one amount and no quantity, so extra seats are
    part of it: one plan per seat count (`BUNDLES_SEATS`). A changed rate
    changes every kobo amount, so `sync_plan_prices` republishes them all.
    """

    PRICE_CURRENCIES = frozenset({Currencies.catalog().code})
    BUNDLES_SEATS = True

    def vendor_amount(self, request: PriceRequest) -> int:
        return Money.convert_minor(request.amount_minor, self.charge_currency)

    def _create_price(self, request: PriceRequest) -> str:
        payload = self.post('/plan', {
            'name': self._plan_name(request),
            'amount': self.vendor_amount(request),
            'interval': VENDOR_INTERVALS[request.interval],
            'currency': CURRENCY,
        })
        return (payload.get('data') or {}).get('plan_code') or ''

    def _retire_price(self, external_id: str) -> None:
        """Paystack can't archive a plan. Nothing new uses it once its row
        is inactive, and its subscribers keep it, which is the price lock."""
        logger.info('paystack: %s retired here; Paystack keeps the plan', external_id)

    @staticmethod
    def _plan_name(request: PriceRequest) -> str:
        cadence = 'yearly' if request.interval == 'year' else 'monthly'
        seats = f' + {request.extra_seats} extra seats' if request.extra_seats else ''
        return f'{request.plan_name}{seats} ({cadence})'
