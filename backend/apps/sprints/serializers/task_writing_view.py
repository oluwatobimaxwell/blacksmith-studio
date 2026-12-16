from rest_framework import serializers

__all__ = ['TaskWritingViewSerializer']


class TaskWritingViewSerializer(serializers.Serializer):
    """A task open in its editor: on its sprint, and itself once it is saved."""

    sprint = serializers.UUIDField()
    task = serializers.UUIDField(required=False)
