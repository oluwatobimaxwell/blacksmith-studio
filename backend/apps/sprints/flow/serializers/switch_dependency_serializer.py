from rest_framework import serializers


class SwitchDependencySerializer(serializers.Serializer):
    """A dependency a switch removes: `ticket` needed `needs` done first."""

    ticket = serializers.CharField()
    needs = serializers.CharField()
