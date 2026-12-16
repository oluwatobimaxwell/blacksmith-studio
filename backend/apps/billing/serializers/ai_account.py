from rest_framework import serializers

from apps.billing.serializers.ai_account_balance import AiAccountBalanceSerializer


class AiAccountSerializer(serializers.Serializer):
    """An instance's own account with an AI provider. `balance` is null when the provider doesn't share it with a key,
    or it could not be read."""

    vendor = serializers.CharField()
    name = serializers.CharField()
    shares_balance = serializers.BooleanField()
    balance = AiAccountBalanceSerializer(allow_null=True)
