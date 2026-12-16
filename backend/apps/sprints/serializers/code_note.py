from rest_framework import serializers

from apps.users.serializers import UserBriefSerializer

from apps.sprints.models import CodeNote
from apps.sprints.services.checks.code_note_service import CodeNoteService

__all__ = ['CodeNoteSerializer']


class CodeNoteSerializer(serializers.ModelSerializer):
    """A review comment as the studio shows it. `moved_by` null with `moved_at` set means the teammate moved it."""

    author = UserBriefSerializer(read_only=True, allow_null=True)
    moved_by = UserBriefSerializer(read_only=True, allow_null=True)
    can_move = serializers.SerializerMethodField(help_text='The reader may reopen or resolve it.')

    class Meta:
        model = CodeNote
        fields = [
            'id', 'path', 'start_line', 'end_line', 'side', 'quote', 'text', 'author', 'state', 'moved_by',
            'moved_at', 'created_at', 'can_move',
        ]
        read_only_fields = fields

    def get_can_move(self, note: CodeNote) -> bool:
        return CodeNoteService.may_move(self.context['request'].user, note, decides=self.context.get('decides'))
