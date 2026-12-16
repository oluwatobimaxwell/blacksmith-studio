"""`?date_from=&date_to=` read once for every dashboard that takes a
window: inclusive dates, the trailing 30 days when none are given."""

from __future__ import annotations

from datetime import timedelta

from django.utils.timezone import localdate
from rest_framework import serializers


class DateWindowParamsSerializer(serializers.Serializer):
    #: The window when the caller passes no dates.
    default_window_days = 30
    #: The longest span a caller may ask for.
    max_span_days = 366

    date_from = serializers.DateField(required=False)
    date_to = serializers.DateField(required=False)

    def validate(self, attrs: dict) -> dict:
        date_to = attrs.get('date_to') or localdate()
        date_from = attrs.get('date_from') or (date_to - timedelta(days=self.default_window_days - 1))
        if date_from > date_to:
            raise serializers.ValidationError('date_from must be on or before date_to.')
        if (date_to - date_from).days > self.max_span_days:
            raise serializers.ValidationError(f'Date range cannot exceed {self.max_span_days} days.')
        attrs['date_from'] = date_from
        attrs['date_to'] = date_to
        return attrs
