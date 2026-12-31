"""`AppBuildSerializer`: one of the workspace's apps being built in Studio, not yet published."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import App
from apps.studio_apps.serializers.app_build_made_in import AppBuildMadeInSerializer
from apps.studio_apps.sources.app_icon_keeper import AppIconKeeper

__all__ = ['AppBuildSerializer']


class AppBuildSerializer(serializers.ModelSerializer):
    #: The project it was started in.
    made_in = AppBuildMadeInSerializer(read_only=True)
    #: Whether any of its code is saved yet, annotated by the list.
    has_code = serializers.BooleanField(read_only=True)
    #: Its icon as Studio keeps it from its latest save; '' for one with none.
    logo_url = serializers.SerializerMethodField()

    class Meta:
        model = App
        fields = ['id', 'key', 'name', 'made_in', 'has_code', 'logo_url', 'created_at']
        read_only_fields = fields

    def get_logo_url(self, obj: App) -> str:
        return AppIconKeeper.url_of(obj)
