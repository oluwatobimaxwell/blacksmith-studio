from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from rest_framework import serializers


class TimezoneQuerySerializer(serializers.Serializer):
    """Days and weeks are read in the caller's own time zone, so a
    ticket closed late on Sunday evening lands on Sunday."""

    timezone = serializers.CharField(required=False, default='UTC')

    def validate_timezone(self, value: str) -> ZoneInfo:
        try:
            return ZoneInfo(value)
        except (ZoneInfoNotFoundError, ValueError) as exc:
            raise serializers.ValidationError('Not a time zone.') from exc
