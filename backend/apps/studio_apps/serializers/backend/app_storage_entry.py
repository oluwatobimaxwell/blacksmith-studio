"""`AppStorageEntrySerializer` — one key an app's backend keeps, as the backend reads it."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import AppStorageEntry

__all__ = ['AppStorageEntrySerializer']


class AppStorageEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = AppStorageEntry
        fields = ['key', 'value', 'size', 'updated_at']
        read_only_fields = fields
