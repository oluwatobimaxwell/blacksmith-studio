from rest_framework import serializers


class SetupStateSerializer(serializers.Serializer):
    steps_done = serializers.ListField(child=serializers.CharField())
    owner_email = serializers.CharField(allow_blank=True)
    workspace_name = serializers.CharField(allow_blank=True)
    required_steps = serializers.ListField(child=serializers.CharField())
    tested_steps = serializers.ListField(child=serializers.CharField())
