from rest_framework import serializers

__all__ = ['CurrencySerializer']


class CurrencySerializer(serializers.Serializer):
    """One currency, as `utils.money.Currencies` describes it."""

    code = serializers.CharField()
    symbol = serializers.CharField()
    name = serializers.CharField()
    label = serializers.CharField()
    decimals = serializers.IntegerField()
    time_zones = serializers.ListField(child=serializers.CharField())
    #: How many of it one US dollar buys; null when it is shown but never
    #: converted to.
    per_usd = serializers.DecimalField(max_digits=18, decimal_places=6, allow_null=True, coerce_to_string=False)
