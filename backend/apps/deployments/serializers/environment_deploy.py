"""What to deploy: the branch's newest commit, unless one is named to deploy again."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['EnvironmentDeploySerializer']


class EnvironmentDeploySerializer(serializers.Serializer):
    commit_sha = serializers.RegexField(r'^[0-9a-f]{7,40}$', required=False)
