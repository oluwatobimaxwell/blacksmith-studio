from rest_framework import serializers

from apps.sprints.serializers.code_note import CodeNoteSerializer

__all__ = ['CodeReviewStateSerializer']


class CodeReviewStateSerializer(serializers.Serializer):
    """The review comments on a ticket's or a project session's change, by file and line."""

    notes = CodeNoteSerializer(many=True)
