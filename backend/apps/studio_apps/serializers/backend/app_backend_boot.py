"""`AppBackendBootSerializer` — what an app's hosted backend is told as it starts."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppBackendBootSerializer']


class AppBackendBootSerializer(serializers.Serializer):
    bundle_url = serializers.URLField(read_only=True, help_text="A signed link to its version's bundle.")
    entry = serializers.CharField(read_only=True, help_text='The bundle file it starts from, under server/.')
    call_key = serializers.CharField(
        read_only=True, help_text='The key Studio signs its calls with, which the backend checks each one against.'
    )
