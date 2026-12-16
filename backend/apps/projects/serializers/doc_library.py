from rest_framework import serializers

from apps.projects.serializers.document import ProjectDocumentSerializer


class DocLibrarySerializer(serializers.Serializer):
    """Every doc a project has."""

    documents = ProjectDocumentSerializer(many=True)
