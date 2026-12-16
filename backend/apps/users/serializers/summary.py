from __future__ import annotations

from rest_framework import serializers

from apps.users.serializers.stats import UserStatsSerializer


class UserSummarySerializer(serializers.Serializer):
    stats = UserStatsSerializer()
