from rest_framework import serializers


class CreditsSummarySerializer(serializers.Serializer):
    """Combined view of the two credit buckets for a billing subject.

    Matches `me.subscription_summary.ai_credits` so the FE strip can
    render without a second fetch. v2 dropped daily caps — only the
    monthly bundle and the topup wallet remain.
    """
    #: The plan's monthly allowance, listed for sale or not (a trial's).
    included_month = serializers.IntegerField()
    included_remaining_month = serializers.IntegerField()
    purchased_balance = serializers.IntegerField()
    #: What can still be spent: the plan's credits left this month plus
    #: the bought ones. What "low" and "out" are measured against.
    available = serializers.IntegerField()
    # Low-balance alert threshold (credits). 0 = alert disabled.
    low_balance_threshold = serializers.IntegerField()


class CreditAlertSettingsSerializer(serializers.Serializer):
    """Write payload for the low-balance alert threshold."""
    low_balance_threshold = serializers.IntegerField(min_value=0)
