"""A page of a chat's history: `GET …/history/`."""

from rest_framework import serializers

from apps.sprints.serializers.task import TaskRunSerializer
from apps.sprints.serializers.task_message import TaskMessageSerializer

__all__ = ['ChatHistorySerializer']


class ChatHistorySerializer(serializers.Serializer):
    """A chat's newest turns up to a moment and what was said among them, oldest first, and where the page starts."""

    runs = TaskRunSerializer(many=True, help_text='Its turns, oldest first.')
    messages = TaskMessageSerializer(many=True, help_text='What was said among them, oldest first.')
    start = serializers.DateTimeField(
        allow_null=True,
        help_text='Where the page starts: pass it as `upto` for the page before. Null when this page reaches the start.',
    )
