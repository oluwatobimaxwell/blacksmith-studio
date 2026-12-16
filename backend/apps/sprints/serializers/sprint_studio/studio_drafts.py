from rest_framework import serializers

from apps.sprints.serializers.sprint_studio.studio_draft_row import StudioDraftRowSerializer

__all__ = ['StudioDraftsSerializer']


class StudioDraftsSerializer(serializers.Serializer):
    results = StudioDraftRowSerializer(many=True)
