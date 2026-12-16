from rest_framework import serializers


class ArtifactStopInputSerializer(serializers.Serializer):
    """The artifact whose agent turns are to stop."""

    document = serializers.UUIDField()
