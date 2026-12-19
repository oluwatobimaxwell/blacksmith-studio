"""`DeveloperSignInBegunSerializer` — what the CLI is told when its sign-in begins."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['DeveloperSignInBegunSerializer']


class DeveloperSignInBegunSerializer(serializers.Serializer):
    device_code = serializers.CharField(read_only=True, help_text='Only the CLI holds this; it polls with it.')
    user_code = serializers.CharField(read_only=True, help_text='The code the person sees, "BCDF-GHJK".')
    verification_url = serializers.URLField(read_only=True, help_text='Where the person approves, code filled in.')
    expires_in = serializers.IntegerField(read_only=True, help_text='Seconds.')
    interval = serializers.IntegerField(read_only=True, help_text='Seconds to wait between polls.')
