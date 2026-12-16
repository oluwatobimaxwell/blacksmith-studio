from __future__ import annotations

from rest_framework import serializers

from apps.previews.models import PreviewVariable

__all__ = ['PreviewVariableSerializer']


class PreviewVariableSerializer(serializers.ModelSerializer):
    """A variable as the browser sees it: a sensitive value never leaves."""

    value = serializers.SerializerMethodField()

    class Meta:
        model = PreviewVariable
        fields = ['id', 'target', 'key', 'value', 'is_secret', 'updated_at']
        read_only_fields = fields

    def get_value(self, variable: PreviewVariable) -> str | None:
        return None if variable.is_secret else variable.value
