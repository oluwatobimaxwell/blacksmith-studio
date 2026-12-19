"""`AppSourceLinkSerializer`: a signed link to download a saved archive of an app's source."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppSourceLinkSerializer']


class AppSourceLinkSerializer(serializers.Serializer):
    url = serializers.URLField(read_only=True, help_text='Good for a few minutes; the browser saves it as a zip.')
