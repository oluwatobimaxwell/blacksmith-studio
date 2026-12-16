from rest_framework import serializers

from apps.users.serializers import UserBriefSerializer

from apps.sprints.serializers.task_chat_summary import TaskChatSummarySerializer

__all__ = ['TaskChatStateSerializer']


class TaskChatStateSerializer(serializers.Serializer):
    """Whose a ticket's current chat is, as one person sees it: theirs to read and write, or someone else's, which
    the ticket's assignee can start a chat of their own beside."""

    chat_id = serializers.UUIDField(allow_null=True, help_text='The current chat; null before anyone has chatted.')
    owner = UserBriefSerializer(allow_null=True, help_text='Whoever started it.')
    mine = serializers.BooleanField(help_text='The current chat is the asker\'s.')
    can_write = serializers.BooleanField(help_text='The asker reads and writes the chat: theirs, or none yet and they are the assignee.')
    can_start = serializers.BooleanField(help_text='The asker may start a chat of their own: the assignee, once the chat is someone else\'s.')
    chats = TaskChatSummarySerializer(many=True, help_text='Every chat on the ticket, oldest first: who is and was on it.')
