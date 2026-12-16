from rest_framework import serializers

from apps.sprints.models import DesignNoteWidth
from apps.sprints.serializers.design_note_element_input import DesignNoteElementInputSerializer

__all__ = ['DesignNoteInputSerializer']


class DesignNoteInputSerializer(serializers.Serializer):
    """What the reviewer saw, on which page and at which width, and a screenshot of it if they have one: as pasted
    (`source_upload_id`) and, when they drew on it, with the drawing burned in (`picture_upload_id`) and its layers.
    Both are uploads for this ticket with purpose `design_review`. `element` is the one it was picked from, when it
    was picked from the page."""

    text = serializers.CharField(max_length=4000)
    page_url = serializers.URLField(max_length=2000, required=False, allow_blank=True, default='')
    width = serializers.ChoiceField(choices=DesignNoteWidth.choices, required=False, default=DesignNoteWidth.DESKTOP)
    source_upload_id = serializers.UUIDField(required=False, allow_null=True, default=None)
    picture_upload_id = serializers.UUIDField(required=False, allow_null=True, default=None)
    drawing = serializers.JSONField(required=False, allow_null=True, default=None)
    element = DesignNoteElementInputSerializer(required=False, allow_null=True, default=None)
