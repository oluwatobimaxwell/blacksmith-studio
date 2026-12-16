from rest_framework import serializers

from apps.projects.models import ArtifactThreadStatus

__all__ = ['ThreadStatusInputSerializer']


class ThreadStatusInputSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=ArtifactThreadStatus.choices)
