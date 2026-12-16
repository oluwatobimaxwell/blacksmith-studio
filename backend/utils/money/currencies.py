"""`Currencies` — every currency the app shows or charges in.

The one place a currency's symbol, words, minor units, readers and rate
are written. Prices are held in the catalog currency, US dollars, and
anything else on screen or on a card is converted from it at the last
moment, by `Money`. The frontend reads this registry from
`/api/billing/currencies/` rather than keeping a copy.
"""

from __future__ import annotations

from utils.money.currency_info import CurrencyInfo
from utils.money.unknown_currency import UnknownCurrency

__all__ = ['CATALOG_CURRENCY', 'Currencies']

#: What every price is held in, as the database and Stripe spell it.
CATALOG_CURRENCY = 'usd'

_ALL = (
    CurrencyInfo(code='USD', symbol='$', name='US dollar', label='dollars'),
    CurrencyInfo(
        code='NGN', symbol='₦', name='Nigerian naira', label='naira',
        time_zones=('Africa/Lagos',), rate_setting='NGN_PER_USD',
    ),
    # Shown for challenge prizes paid in them; never charged or converted.
    CurrencyInfo(code='GBP', symbol='£', name='British pound', label='pounds'),
    CurrencyInfo(code='EUR', symbol='€', name='Euro', label='euros'),
)


class Currencies:
    _BY_CODE = {currency.code: currency for currency in _ALL}

    @classmethod
    def get(cls, code: str) -> CurrencyInfo:
        currency = cls._BY_CODE.get((code or '').upper())
        if currency is None:
            raise UnknownCurrency(f'No currency {code!r}.')
        return currency

    @classmethod
    def catalog(cls) -> CurrencyInfo:
        return cls.get(CATALOG_CURRENCY)

    @classmethod
    def all(cls) -> tuple[CurrencyInfo, ...]:
        return _ALL
