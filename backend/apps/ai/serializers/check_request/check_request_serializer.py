from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.ai.models import CheckRequest
from apps.ai.utils import agent_first_name
from apps.ai.serializers.check_request.check_answer_serializer import CheckAnswerSerializer


class CheckRequestSerializer(serializers.ModelSerializer):
    """A check request as its card shows it."""

    #: Only this learner sees the card; the rest of a channel does not.
    user_id = serializers.IntegerField(read_only=True)
    #: Where it was asked, so a banner anywhere in the project can lead back to it.
    conversation_id = serializers.UUIDField(read_only=True)
    project_id = serializers.UUIDField(source='conversation.project_id', read_only=True, allow_null=True)
    asked_by = serializers.SerializerMethodField()
    #: The teammate who asked, for its avatar.
    asked_by_slug = serializers.CharField(source='claim_check.agent_slug', read_only=True)
    claim = serializers.CharField(source='claim_check.sentence', read_only=True)
    #: The one thing to find out; blank on checks from before teammates wrote one.
    question = serializers.CharField(source='claim_check.question', read_only=True)
    answer = serializers.SerializerMethodField()

    class Meta:
        model = CheckRequest
        fields = ['id', 'user_id', 'conversation_id', 'project_id', 'asked_by', 'asked_by_slug', 'claim', 'question', 'due_at', 'status', 'outcome', 'follow_up_asked', 'answer']
        read_only_fields = fields

    @staticmethod
    def get_asked_by(obj: CheckRequest) -> str:
        return agent_first_name(obj.claim_check.agent_slug)

    @staticmethod
    @extend_schema_field(CheckAnswerSerializer(allow_null=True))
    def get_answer(obj: CheckRequest) -> dict | None:
        answer = obj.latest_answer
        return CheckAnswerSerializer(answer).data if answer else None
