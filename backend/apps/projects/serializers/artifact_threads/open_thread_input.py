from rest_framework import serializers

__all__ = ['OpenThreadInputSerializer']


class OpenThreadInputSerializer(serializers.Serializer):
    anchor = serializers.DictField()
    quote = serializers.CharField(max_length=2000)
    body = serializers.CharField(max_length=4000)
    asks_agent = serializers.BooleanField(default=True)
