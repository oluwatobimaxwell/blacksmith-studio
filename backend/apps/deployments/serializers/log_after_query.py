"""Which of a log to read: what comes after the cursor already read, a line number for a running deploy's logs, a
character for a deploy's build log."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['LogAfterQuerySerializer']


class LogAfterQuerySerializer(serializers.Serializer):
    after = serializers.IntegerField(min_value=0, required=False, default=0)
