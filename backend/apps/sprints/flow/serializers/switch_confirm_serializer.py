from rest_framework import serializers

from apps.projects.models import DeliveryMode


class SwitchConfirmSerializer(serializers.Serializer):
    """The switch the person confirmed: the mode, and the preview's `revision` they read."""

    to = serializers.ChoiceField(choices=DeliveryMode.choices)
    revision = serializers.CharField(max_length=64)
