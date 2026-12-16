from rest_framework import serializers

from apps.projects.services import FrameVerdict

__all__ = ['TestEnvironmentSerializer']


class TestEnvironmentSerializer(serializers.Serializer):
    """Where design review looks, and whether the site lets the studio show it in a frame."""

    url = serializers.URLField(allow_blank=True)
    frame = serializers.ChoiceField(choices=[verdict.value for verdict in FrameVerdict])
