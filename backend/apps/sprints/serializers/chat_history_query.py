"""Which page of a chat's history to read: `GET …/history/?turns=&upto=`."""

from rest_framework import serializers

__all__ = ['ChatHistoryQuerySerializer']


class ChatHistoryQuerySerializer(serializers.Serializer):
    """How many turns a page holds, and the moment it reads back from: none for the newest page, a page's `start`
    for the one before it."""

    turns = serializers.IntegerField(
        min_value=1, max_value=100, default=20, help_text='How many turns the page holds, with what was said among them.',
    )
    upto = serializers.DateTimeField(
        required=False, help_text="Read back from here, inclusive: the newer page's `start`. Left out for the newest.",
    )
