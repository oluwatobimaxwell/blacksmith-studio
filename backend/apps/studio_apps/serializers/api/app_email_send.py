"""`AppEmailSendSerializer` — an email an app asks Studio to send: to whom, its subject, its text and a button."""

from __future__ import annotations

from typing import ClassVar

from rest_framework import serializers

from apps.studio_apps.models import AppEmail
from apps.studio_apps.serializers.api.app_email_action import AppEmailActionSerializer

__all__ = ['AppEmailSendSerializer']


class AppEmailSendSerializer(serializers.Serializer):
    """Text, not HTML: Studio lays it out. Each address gets an email of its own, none seeing the others."""

    MOST_RECIPIENTS: ClassVar[int] = 10

    to = serializers.ListField(child=serializers.EmailField(), min_length=1, max_length=MOST_RECIPIENTS)
    subject = serializers.CharField(max_length=AppEmail.SUBJECT_LENGTH)
    text = serializers.CharField(max_length=AppEmail.TEXT_LENGTH)
    action = AppEmailActionSerializer(required=False)
    #: The app's own name for this send: asked again with it, an address already sent it gets nothing more.
    key = serializers.CharField(max_length=AppEmail.KEY_LENGTH, required=False, default='')

    def validate_subject(self, subject: str) -> str:
        if '\n' in subject or '\r' in subject:
            raise serializers.ValidationError('A subject is one line.')
        return subject
