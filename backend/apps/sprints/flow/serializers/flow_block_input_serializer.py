from rest_framework import serializers


class FlowBlockInputSerializer(serializers.Serializer):
    reason = serializers.CharField(max_length=2000, help_text='What blocks the ticket.')
