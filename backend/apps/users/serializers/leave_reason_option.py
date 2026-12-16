from __future__ import annotations

from rest_framework import serializers


class LeaveReasonOptionSerializer(serializers.Serializer):
    value = serializers.CharField()
    label = serializers.CharField()
