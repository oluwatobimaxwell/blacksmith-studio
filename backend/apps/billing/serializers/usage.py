from rest_framework import serializers

from apps.billing.models import UsageCounter


class UsageCounterSerializer(serializers.ModelSerializer):
    class Meta:
        model = UsageCounter
        fields = [
            'id',
            'metric',
            'period_kind',
            'period_start',
            'period_end',
            'count',
            'scope_id',
        ]
        read_only_fields = fields
