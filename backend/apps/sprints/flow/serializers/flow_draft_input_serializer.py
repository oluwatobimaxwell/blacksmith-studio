"""`FlowDraftInputSerializer` — a ticket's intent or spec as a person wrote it."""

from __future__ import annotations

from rest_framework import serializers


class FlowDraftInputSerializer(serializers.Serializer):
    text = serializers.CharField(max_length=20000)
