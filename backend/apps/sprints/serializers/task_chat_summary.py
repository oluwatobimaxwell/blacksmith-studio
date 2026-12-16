from rest_framework import serializers

from apps.users.serializers import UserBriefSerializer

__all__ = ['TaskChatSummarySerializer']


class TaskChatSummarySerializer(serializers.Serializer):
    """One chat on a ticket as anyone on the project sees it: whose, when, and whether it is going on now."""

    id = serializers.UUIDField()
    owner = UserBriefSerializer(allow_null=True)
    started_at = serializers.DateTimeField()
    last_active_at = serializers.DateTimeField()
    is_working = serializers.BooleanField(help_text='Its teammate is working this minute.')
    is_current = serializers.BooleanField(help_text="The ticket's work goes through it now.")
