"""Asking for a password reset link."""

from __future__ import annotations

from rest_framework import serializers


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()
