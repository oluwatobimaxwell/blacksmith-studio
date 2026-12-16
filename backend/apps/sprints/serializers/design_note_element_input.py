from rest_framework import serializers

__all__ = ['DesignNoteElementInputSerializer']


class DesignNoteElementInputSerializer(serializers.Serializer):
    """The element a note was picked from on the page: where to find it, what it says, its size, and the component
    that drew it when the page's build still names them."""

    selector = serializers.CharField(max_length=500)
    text = serializers.CharField(max_length=300, required=False, allow_blank=True, default='')
    width = serializers.IntegerField(min_value=0, max_value=100_000)
    height = serializers.IntegerField(min_value=0, max_value=100_000)
    component = serializers.CharField(max_length=120, required=False, allow_blank=True, default='')
