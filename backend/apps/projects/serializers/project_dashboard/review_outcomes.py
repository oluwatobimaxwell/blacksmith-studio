from __future__ import annotations

from rest_framework import serializers


class ReviewOutcomesSerializer(serializers.Serializer):
    approved = serializers.IntegerField()
    changes_requested = serializers.IntegerField()
    pending_or_incomplete = serializers.IntegerField()
