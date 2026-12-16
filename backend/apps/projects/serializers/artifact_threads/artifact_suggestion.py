from rest_framework import serializers

from apps.users.serializers import ActorSerializer
from apps.projects.models import ArtifactSuggestion

__all__ = ['ArtifactSuggestionSerializer']


class ArtifactSuggestionSerializer(serializers.ModelSerializer):
    made_by = ActorSerializer(read_only=True)

    class Meta:
        model = ArtifactSuggestion
        fields = ['id', 'change', 'status', 'made_by', 'created_at', 'decided_at']
        read_only_fields = fields
