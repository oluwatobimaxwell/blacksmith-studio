from rest_framework import serializers

__all__ = ['DesignNoteRedrawInputSerializer']


class DesignNoteRedrawInputSerializer(serializers.Serializer):
    """A note's screenshot drawn on again: the new picture, uploaded with purpose `design_review`, and its layers."""

    picture_upload_id = serializers.UUIDField()
    drawing = serializers.JSONField()
