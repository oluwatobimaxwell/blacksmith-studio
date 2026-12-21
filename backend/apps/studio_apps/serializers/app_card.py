"""`AppCardSerializer`: one composer card an outside app adds, with the screen where one is picked."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.services.app_hosting import AppHosting

__all__ = ['AppCardSerializer']


class AppCardSerializer(serializers.Serializer):
    kind = serializers.CharField(read_only=True)
    label = serializers.CharField(read_only=True)
    icon = serializers.CharField(read_only=True)
    #: The picking screen, on the app's own origin; given the version in the context.
    url = serializers.SerializerMethodField()

    def get_url(self, obj) -> str:
        return AppHosting.place_url(self.context['version'], obj.place)
