"""`AppProfileSerializer` — how an outside app presents itself on its page, its images where its origin serves them."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.studio_apps.models import AppVersion
from apps.studio_apps.serializers.app_screenshot import AppScreenshotSerializer
from apps.studio_apps.services.app_hosting import AppHosting
from apps.studio_apps.sources.app_icon_keeper import AppIconKeeper

__all__ = ['AppProfileSerializer']


class AppProfileSerializer(serializers.Serializer):
    """Read from a version: every part '' or empty where its manifest leaves it out."""

    description = serializers.CharField(source='declared.profile.description', read_only=True)
    release_notes = serializers.CharField(source='declared.profile.release_notes', read_only=True)
    author_name = serializers.CharField(source='declared.profile.author_name', read_only=True)
    author_url = serializers.CharField(source='declared.profile.author_url', read_only=True)
    author_logo_url = serializers.SerializerMethodField()
    logo_url = serializers.SerializerMethodField()
    screenshots = serializers.SerializerMethodField()
    category = serializers.CharField(source='declared.profile.category', read_only=True)
    license = serializers.CharField(source='declared.profile.license', read_only=True)
    website = serializers.CharField(source='declared.profile.website', read_only=True)
    support = serializers.CharField(source='declared.profile.support', read_only=True)
    privacy = serializers.CharField(source='declared.profile.privacy', read_only=True)
    terms = serializers.CharField(source='declared.profile.terms', read_only=True)

    def get_logo_url(self, obj: AppVersion) -> str:
        """Its logo on its own origin; '' when it has none. A dev install's is the icon Studio keeps from the app's
        latest save, which shows while no machine runs it, as the rest of its files, fetched from that machine, do not."""
        if obj.app.is_in_development:
            return AppIconKeeper.url_of(obj.app)
        return self._image_url(obj, obj.declared.profile.logo)

    def get_author_logo_url(self, obj: AppVersion) -> str:
        """Its author's logo on its own origin; '' when it has none."""
        return self._image_url(obj, obj.declared.profile.author_logo)

    @staticmethod
    def _image_url(obj: AppVersion, path: str) -> str:
        return AppHosting.screen_url(obj, path) if path else ''

    @extend_schema_field(AppScreenshotSerializer(many=True))
    def get_screenshots(self, obj: AppVersion) -> list[dict[str, str]]:
        return [
            {'url': AppHosting.screen_url(obj, shot.path), 'caption': shot.caption}
            for shot in obj.declared.profile.screenshots
        ]
