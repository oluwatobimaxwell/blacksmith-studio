from rest_framework import serializers

from apps.sprints.models import DesignNoteState

__all__ = ['DesignNoteMoveInputSerializer']


class DesignNoteMoveInputSerializer(serializers.Serializer):
    state = serializers.ChoiceField(choices=DesignNoteState.choices)
