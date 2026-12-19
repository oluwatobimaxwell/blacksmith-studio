"""`AppFileLinkSerializer` — a file and a signed link to it: to put it after a grant, or to read it."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.serializers.backend.app_file import AppFileSerializer

__all__ = ['AppFileLinkSerializer']


class AppFileLinkSerializer(serializers.Serializer):
    file = AppFileSerializer(read_only=True)
    url = serializers.URLField(read_only=True, help_text='Good for a few minutes.')
