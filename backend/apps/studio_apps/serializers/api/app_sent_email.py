"""`AppSentEmailSerializer` — what became of one address an app asked to email; a send answers `{"emails": [...]}`."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import AppEmailState

__all__ = ['AppSentEmailSerializer']


class AppSentEmailSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    to = serializers.EmailField(source='to_address')
    #: `queued` for the mail worker, or `suppressed` where the address unsubscribed: it is not sent.
    state = serializers.ChoiceField(choices=AppEmailState.choices)
