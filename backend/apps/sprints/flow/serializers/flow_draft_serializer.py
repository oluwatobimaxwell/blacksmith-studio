"""`FlowDraftSerializer` — one part Flow drafts on a ticket, as its page reads it: its text, and who approved it."""

from __future__ import annotations

from rest_framework import serializers

from apps.sprints.models import FlowDraftPart, TaskStatus


class FlowDraftSerializer(serializers.Serializer):
    part = serializers.ChoiceField(choices=FlowDraftPart.choices)
    stage = serializers.ChoiceField(choices=TaskStatus.choices)
    text = serializers.CharField(allow_blank=True)
    approved_at = serializers.DateTimeField(allow_null=True)
    approved_by_name = serializers.CharField(allow_blank=True)
