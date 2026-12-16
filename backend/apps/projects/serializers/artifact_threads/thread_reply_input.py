from rest_framework import serializers

__all__ = ['ThreadReplyInputSerializer']


class ThreadReplyInputSerializer(serializers.Serializer):
    body = serializers.CharField(max_length=4000)
