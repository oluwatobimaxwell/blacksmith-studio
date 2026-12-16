from rest_framework import serializers


class AiAccountAmountSerializer(serializers.Serializer):
    """What is left in one currency. Amounts are as the provider writes them, such as "12.40"."""

    currency = serializers.CharField()
    total = serializers.CharField()
    topped_up = serializers.CharField()
    granted = serializers.CharField()
