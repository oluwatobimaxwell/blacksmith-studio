from rest_framework import serializers


class InviteProjectAddSerializer(serializers.Serializer):
    """A workspace project for a standing invite to put its invitee on when they accept."""

    project_id = serializers.UUIDField()
