"""Setting a new password from a reset link."""

from __future__ import annotations

from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers


class PasswordResetConfirmSerializer(serializers.Serializer):
    code = serializers.CharField()
    new_password = serializers.CharField(write_only=True, validators=[validate_password])
