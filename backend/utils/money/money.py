"""`Money` — writing an amount in a currency, and converting it.

Every amount the backend writes for a reader, and every conversion out of
the catalog's dollars, comes through here, so a currency is spelled one
way everywhere and converts at one rate."""

from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal

from utils.money.currencies import CATALOG_CURRENCY, Currencies

__all__ = ['Money']


class Money:
    @staticmethod
    def format_minor(amount_minor: int, currency: str) -> str:
        """"$19", "₦15,999.50": an amount in minor units, no ".00" on a
        whole one, thousands grouped."""
        return Money.format_major(Money.to_major(amount_minor, currency), currency)

    @staticmethod
    def format_major(amount, currency: str) -> str:
        """An amount in major units (naira, dollars), written the same way."""
        info = Currencies.get(currency)
        value = Decimal(str(amount))
        whole = value == value.to_integral_value()
        places = 0 if whole else info.decimals
        figure = f'{value.quantize(Decimal(1).scaleb(-places), rounding=ROUND_HALF_UP):,.{places}f}'
        return f'{info.symbol}{figure}'

    @staticmethod
    def convert_minor(amount_minor: int, to_currency: str, from_currency: str = CATALOG_CURRENCY) -> int:
        """`amount_minor` of one currency in the other's minor units, at the
        registry's rates. Raises for a currency with no rate."""
        return Money._from_major(Money.to_major(amount_minor, from_currency), from_currency, to_currency)

    @staticmethod
    def convert_usd_micros(micros: int, to_currency: str) -> int:
        """USD micros (dollars × 1M), for a sub-cent price, in `to_currency`'s
        minor units, rounded once."""
        return Money._from_major(Decimal(micros) / 1_000_000, 'USD', to_currency)

    @staticmethod
    def to_major(amount_minor: int, currency: str) -> Decimal:
        """Minor units as major ones, exactly: kobo to naira."""
        return Decimal(amount_minor) / Currencies.get(currency).minor_per_major

    @staticmethod
    def _from_major(amount: Decimal, from_currency: str, to_currency: str) -> int:
        if amount <= 0:
            return 0
        source, target = Currencies.get(from_currency), Currencies.get(to_currency)
        if source.per_usd is None or target.per_usd is None:
            raise ValueError(f'No rate between {source.code} and {target.code}.')
        converted = amount / source.per_usd * target.per_usd * target.minor_per_major
        return int(converted.quantize(Decimal(1), rounding=ROUND_HALF_UP))
