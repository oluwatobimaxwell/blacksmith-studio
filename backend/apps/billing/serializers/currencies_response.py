from rest_framework import serializers

from apps.billing.serializers.currency import CurrencySerializer

__all__ = ['CurrenciesResponseSerializer']


class CurrenciesResponseSerializer(serializers.Serializer):
    """Every currency the app shows, and the one prices are held in."""

    catalog = serializers.CharField()
    currencies = CurrencySerializer(many=True)
