from rest_framework import serializers

__all__ = ['QuestionNoteSerializer']


class QuestionNoteSerializer(serializers.Serializer):
    """What the developer added beside their answer to one question."""

    notes = serializers.CharField(max_length=4000)
