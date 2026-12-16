from rest_framework import serializers


class SetupValuesSerializer(serializers.Serializer):
    """A step's values by setting name. A secret left blank keeps what was saved."""

    values = serializers.DictField(child=serializers.CharField(allow_blank=True))
