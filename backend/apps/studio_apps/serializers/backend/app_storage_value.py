"""`AppStorageValueSerializer` — the value an app's backend sets a key to."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.storage.app_data_limits import AppDataLimits

__all__ = ['AppStorageValueSerializer']


class AppStorageValueSerializer(serializers.Serializer):
    value = serializers.JSONField(help_text=f'Any JSON, at most {AppDataLimits.VALUE_BYTES // 1024} KB.')
