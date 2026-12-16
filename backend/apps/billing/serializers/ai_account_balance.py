from rest_framework import serializers

from apps.billing.serializers.ai_account_amount import AiAccountAmountSerializer


class AiAccountBalanceSerializer(serializers.Serializer):
    #: Whether the balance still covers calls.
    is_available = serializers.BooleanField()
    amounts = AiAccountAmountSerializer(many=True)
