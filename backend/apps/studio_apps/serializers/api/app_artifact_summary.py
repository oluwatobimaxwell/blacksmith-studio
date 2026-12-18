"""`AppArtifactSummarySerializer` — an artifact in Studio's list for apps: everything but its body, which its own
address gives."""

from __future__ import annotations

from rest_framework import serializers

from apps.projects.models import ProjectDocument

__all__ = ['AppArtifactSummarySerializer']


class AppArtifactSummarySerializer(serializers.ModelSerializer):
    #: Left out of the list, and deferred from its query.
    HEAVY = ('body', 'content')

    class Meta:
        model = ProjectDocument
        fields = ['id', 'project', 'kind', 'format', 'title', 'summary', 'created_at', 'updated_at']
        read_only_fields = fields
