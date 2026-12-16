from rest_framework import serializers

from apps.sprints.models import CodeNoteSide

__all__ = ['CodeNoteInputSerializer']


class CodeNoteInputSerializer(serializers.Serializer):
    """A comment on picked lines of the change, as they read when it was written."""

    path = serializers.CharField(max_length=1000)
    start_line = serializers.IntegerField(min_value=1)
    end_line = serializers.IntegerField(min_value=1)
    side = serializers.ChoiceField(choices=CodeNoteSide.choices, default=CodeNoteSide.NEW)
    quote = serializers.CharField(required=False, allow_blank=True, default='', max_length=20000)
    text = serializers.CharField(max_length=10000)
