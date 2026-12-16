from rest_framework import serializers


class SetupWorkspaceSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=200, error_messages={'blank': 'Give the workspace a name.'})
