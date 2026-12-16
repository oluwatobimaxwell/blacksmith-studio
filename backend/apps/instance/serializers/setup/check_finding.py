from rest_framework import serializers


class CheckFindingSerializer(serializers.Serializer):
    status = serializers.CharField()
    finding = serializers.CharField()
    fix = serializers.CharField(allow_blank=True)
