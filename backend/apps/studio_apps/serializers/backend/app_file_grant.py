"""`AppFileGrantSerializer` — the file an app's backend is about to put."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppFileGrantSerializer']


class AppFileGrantSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=255)
    content_type = serializers.CharField(max_length=128)
    size = serializers.IntegerField(min_value=1, help_text='Exactly the bytes it will put: the link takes no other.')
