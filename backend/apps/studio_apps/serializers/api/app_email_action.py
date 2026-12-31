"""`AppEmailActionSerializer` — the one button an app's email may have."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import AppEmail

__all__ = ['AppEmailActionSerializer']


class AppEmailActionSerializer(serializers.Serializer):
    label = serializers.CharField(max_length=AppEmail.ACTION_LABEL_LENGTH)
    #: A web address: `http` or `https`.
    url = serializers.URLField(max_length=500)

    def validate_url(self, url: str) -> str:
        if not url.startswith(('https://', 'http://')):
            raise serializers.ValidationError('The button must open a web address, starting https://.')
        return url
