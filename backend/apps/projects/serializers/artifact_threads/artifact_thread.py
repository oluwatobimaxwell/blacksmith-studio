from rest_framework import serializers

from apps.comments.serializers import CommentSerializer
from apps.users.serializers import ActorSerializer
from apps.projects.models import ArtifactThread
from apps.projects.serializers.artifact_threads.artifact_suggestion import ArtifactSuggestionSerializer

__all__ = ['ArtifactThreadSerializer']


class ArtifactThreadSerializer(serializers.ModelSerializer):
    created_by = ActorSerializer(read_only=True)
    comments = CommentSerializer(many=True, read_only=True)
    suggestions = ArtifactSuggestionSerializer(many=True, read_only=True)
    awaiting_agent = serializers.BooleanField(read_only=True)

    class Meta:
        model = ArtifactThread
        fields = [
            'id',
            'anchor',
            'quote',
            'status',
            'asks_agent',
            'awaiting_agent',
            'created_by',
            'created_at',
            'resolved_at',
            'comments',
            'suggestions',
        ]
        read_only_fields = fields
