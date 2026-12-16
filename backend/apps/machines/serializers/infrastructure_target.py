"""A project's kind of environment deploying to an infrastructure."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['InfrastructureTargetSerializer']


class InfrastructureTargetSerializer(serializers.Serializer):
    """`id` is the deploy target's own, which its pages in a project's Infrastructures are addressed by."""

    id = serializers.UUIDField(read_only=True)
    project = serializers.UUIDField(source='setup.project_id')
    project_name = serializers.CharField(source='setup.project.name')
    kind = serializers.CharField()
