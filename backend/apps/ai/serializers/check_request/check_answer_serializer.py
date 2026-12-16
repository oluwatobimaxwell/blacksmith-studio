from __future__ import annotations

from rest_framework import serializers

from apps.ai.models import CheckAnswer
from apps.ai.utils import agent_first_name


class CheckAnswerSerializer(serializers.ModelSerializer):
    """One answer to a check request, with the ask it answers, so the
    learner's message can show what it was in reply to and what is next."""

    request_id = serializers.UUIDField(read_only=True)
    message_id = serializers.UUIDField(read_only=True, allow_null=True)
    user_id = serializers.IntegerField(source='request.user_id', read_only=True)
    asked_by = serializers.SerializerMethodField()
    asked_by_slug = serializers.CharField(source='request.claim_check.agent_slug', read_only=True)
    due_at = serializers.DateTimeField(source='request.due_at', read_only=True)
    can_try_again = serializers.BooleanField(read_only=True)

    class Meta:
        model = CheckAnswer
        fields = [
            'id', 'request_id', 'message_id', 'user_id', 'asked_by', 'asked_by_slug',
            'finding', 'url', 'outcome', 'due_at', 'can_try_again',
        ]
        read_only_fields = fields

    @staticmethod
    def get_asked_by(obj: CheckAnswer) -> str:
        return agent_first_name(obj.request.claim_check.agent_slug)
