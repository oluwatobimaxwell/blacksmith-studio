from rest_framework import serializers


class StepValueSerializer(serializers.Serializer):
    """One value as the wizard shows it: a secret's `value` is always blank."""

    name = serializers.CharField()
    secret = serializers.BooleanField()
    is_set = serializers.BooleanField()
    value = serializers.CharField(allow_blank=True)
    source = serializers.CharField()
    required = serializers.BooleanField()
