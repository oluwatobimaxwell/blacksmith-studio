from rest_framework import serializers

__all__ = ['ForkTemplateSerializer']


class ForkTemplateSerializer(serializers.Serializer):
    template_id = serializers.UUIDField()
