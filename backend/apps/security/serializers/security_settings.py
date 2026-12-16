"""How a project is scanned."""

from __future__ import annotations

from rest_framework import serializers

from apps.security.models import SecuritySettings

__all__ = ['SecuritySettingsSerializer']


class SecuritySettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SecuritySettings
        fields = ['scan_on_push', 'schedule']
