from rest_framework import serializers

from apps.users.models import StudioSettings

__all__ = ['StudioSettingsSerializer']


class StudioSettingsSerializer(serializers.ModelSerializer):
    """The signed-in developer's studio settings, for every ticket's studio."""

    class Meta:
        model = StudioSettings
        fields = ['working_style']
