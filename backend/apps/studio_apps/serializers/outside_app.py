"""`OutsideAppSerializer` — the version of an outside app a workspace runs: what Studio draws for it, and where its
screen is."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.studio_apps.models import AppVersion, ReviewStatus
from apps.studio_apps.serializers.app_card import AppCardSerializer
from apps.studio_apps.serializers.app_development import AppDevelopmentSerializer
from apps.studio_apps.serializers.app_group import AppGroupSerializer
from apps.studio_apps.serializers.app_item import AppItemSerializer
from apps.studio_apps.serializers.app_permission import AppPermissionSerializer
from apps.studio_apps.serializers.app_profile import AppProfileSerializer
from apps.studio_apps.services.app_hosting import AppHosting
from apps.studio_apps.tunnel.dev_lease import DevLease
from apps.users.serializers._utils import user_display_name

__all__ = ['OutsideAppSerializer']


class OutsideAppSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='app.name', read_only=True)
    is_reviewed = serializers.SerializerMethodField()
    group = AppGroupSerializer(source='declared.group', read_only=True)
    shows_in = serializers.ListField(child=serializers.CharField(), source='declared.shows_in', read_only=True)
    screen_url = serializers.SerializerMethodField()
    profile = AppProfileSerializer(source='*', read_only=True)
    released_at = serializers.DateTimeField(source='created_at', read_only=True)
    connect = serializers.ListField(child=serializers.CharField(), source='declared.connect', read_only=True)
    studio_api = serializers.CharField(source='declared.studio_api', read_only=True)
    tools = AppItemSerializer(source='declared.tools', many=True, read_only=True)
    skills = AppItemSerializer(source='declared.skills', many=True, read_only=True)
    permissions = AppPermissionSerializer(source='declared.permissions', many=True, read_only=True)
    calls = serializers.ListField(child=serializers.CharField(), source='declared.calls', read_only=True)
    composer_cards = serializers.SerializerMethodField()
    development = serializers.SerializerMethodField()

    class Meta:
        model = AppVersion
        fields = [
            'name',
            'version',
            'is_reviewed',
            'group',
            'shows_in',
            'screen_url',
            'profile',
            'released_at',
            'size',
            'connect',
            'studio_api',
            'tools',
            'skills',
            'permissions',
            'calls',
            'composer_cards',
            'development',
        ]
        read_only_fields = fields

    def get_is_reviewed(self, obj: AppVersion) -> bool:
        return obj.review_status == ReviewStatus.REVIEWED

    @extend_schema_field(AppCardSerializer(many=True))
    def get_composer_cards(self, obj: AppVersion) -> list[dict]:
        return AppCardSerializer(obj.declared.cards, many=True, context={'version': obj}).data

    @extend_schema_field(AppDevelopmentSerializer(allow_null=True))
    def get_development(self, obj: AppVersion) -> dict | None:
        """For a dev install: whose machine runs it, and whether it runs there now. None for any other app."""
        developer = obj.app.developer
        if developer is None:
            return None
        return {
            'developer': user_display_name(developer),
            'is_running': obj.backends.filter(DevLease().live()).exists(),
        }

    def get_screen_url(self, obj: AppVersion) -> str:
        """The page its tab opens, on its own origin."""
        return AppHosting.screen_url(obj, obj.declared.tab_ui)
