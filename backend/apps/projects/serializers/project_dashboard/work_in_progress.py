from __future__ import annotations

from rest_framework import serializers


class WorkInProgressSerializer(serializers.Serializer):
    active_sprints = serializers.IntegerField()
    todo = serializers.IntegerField()
    in_progress = serializers.IntegerField()
    in_review = serializers.IntegerField()
    blocked = serializers.IntegerField()
