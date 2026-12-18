"""`AppPermissionSerializer` — a permission an app's manifest asks for, with its reason."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import DataAccess, DataArea

__all__ = ['AppPermissionSerializer']


class AppPermissionSerializer(serializers.Serializer):
    scope = serializers.CharField()
    area = serializers.ChoiceField(choices=DataArea.choices)
    access = serializers.ChoiceField(choices=DataAccess.choices)
    label = serializers.CharField(read_only=True)
    reason = serializers.CharField()
    is_optional = serializers.BooleanField()
