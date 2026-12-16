from rest_framework import serializers

__all__ = ['InfrastructureAttachSerializer']


class InfrastructureAttachSerializer(serializers.Serializer):
    """The project an infrastructure becomes the own of; none to share it with the whole workspace again."""

    project = serializers.UUIDField(allow_null=True)
