from rest_framework import serializers


class SetupFinishedSerializer(serializers.Serializer):
    workspace_id = serializers.UUIDField()
