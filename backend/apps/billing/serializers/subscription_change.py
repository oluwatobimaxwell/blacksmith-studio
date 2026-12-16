from __future__ import annotations

from rest_framework import serializers

__all__ = ['SubscriptionChangeSerializer']


class SubscriptionChangeSerializer(serializers.Serializer):
    #: False while the change waits on payment; nothing has changed yet.
    applied = serializers.BooleanField()
    #: Where the buyer finishes paying when it waits: a card check, or
    #: another card. Empty once applied.
    payment_url = serializers.CharField(allow_blank=True)
    #: Where to pay for the trials bought with a plan, once it applied.
    #: Empty when none were.
    trials_payment_url = serializers.CharField(allow_blank=True)
