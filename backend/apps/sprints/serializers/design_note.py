from rest_framework import serializers

from apps.users.serializers import UserBriefSerializer
from utils.stored_file_url_field import StoredFileUrlField

from apps.sprints.models import DesignNote

__all__ = ['DesignNoteSerializer']


class DesignNoteSerializer(serializers.ModelSerializer):
    """A note as the studio lists it. `moved_by` null with `moved_at` set means the teammate moved it."""

    author = UserBriefSerializer(read_only=True, allow_null=True)
    moved_by = UserBriefSerializer(read_only=True, allow_null=True)
    #: The screenshot as the note shows it, the drawing burned in; '' without one.
    picture_url = StoredFileUrlField(source='picture')
    #: The screenshot as pasted, to draw on again.
    source_url = StoredFileUrlField(source='picture_source')
    #: The drawing's layers: `{width, height, shapes}`, or empty when nothing was drawn.
    drawing = serializers.JSONField(read_only=True)
    #: The element it was picked from: `{selector, text, width, height, component}`, or empty.
    element = serializers.JSONField(read_only=True)

    class Meta:
        model = DesignNote
        fields = [
            'id', 'page_url', 'width', 'text', 'picture_url', 'source_url', 'drawing', 'element', 'author', 'state', 'moved_by',
            'moved_at', 'created_at',
        ]
        read_only_fields = fields
