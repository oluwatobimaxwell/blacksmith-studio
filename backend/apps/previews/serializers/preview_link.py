from __future__ import annotations

from rest_framework import serializers

__all__ = ['PreviewLinkSerializer']


class PreviewLinkSerializer(serializers.Serializer):
    kind = serializers.ChoiceField(choices=['frontend', 'backend', 'docs'])
    label = serializers.CharField()
    url = serializers.CharField()
    is_page = serializers.BooleanField()
