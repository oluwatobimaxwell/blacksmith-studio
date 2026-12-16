"""Serializers for the `/connection/status/` endpoint.

The shape mirrors `ProjectGithubStatusService.ProjectGithubStatus`
layer-for-layer. `app` and `repo` are omitted from the response when
the caller didn't pass `project_id` (user-only check).
"""

from __future__ import annotations

from rest_framework import serializers

from apps.github.services.project_github_status import StatusReason

__all__ = [
    'AppLayerSerializer',
    'OAuthLayerSerializer',
    'ProjectGithubStatusSerializer',
    'RepoLayerSerializer',
]


class OAuthLayerSerializer(serializers.Serializer):
    connected = serializers.BooleanField()
    username = serializers.CharField(allow_blank=True)
    avatar_url = serializers.CharField(allow_blank=True)


class AppLayerSerializer(serializers.Serializer):
    installed = serializers.BooleanField()
    installation_id = serializers.IntegerField(allow_null=True)


class RepoLayerSerializer(serializers.Serializer):
    linked = serializers.BooleanField()
    full_name = serializers.CharField(allow_blank=True)
    accessible = serializers.BooleanField()


class ProjectGithubStatusSerializer(serializers.Serializer):
    is_connected = serializers.BooleanField()
    reason = serializers.ChoiceField(choices=StatusReason.ALL)
    oauth = OAuthLayerSerializer()
    # Project-aware fields — omitted when the caller didn't pass
    # `project_id`.
    app = AppLayerSerializer(required=False, allow_null=True)
    repo = RepoLayerSerializer(required=False, allow_null=True)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Drop project-only layers when they're absent on the source —
        # the FE branches on `app in body` so an explicit `null`
        # would muddle the contract.
        if getattr(instance, 'app', None) is None:
            data.pop('app', None)
        if getattr(instance, 'repo', None) is None:
            data.pop('repo', None)
        return data
