"""Canvas serializers.

`html` is only ever emitted as a JSON string. It is never served as a
document — a URL of its own would hand it a real origin, and the whole
sandbox rests on it not having one.
"""

from rest_framework import serializers

from apps.ai.models import MessageCanvas


class MessageCanvasSerializer(serializers.ModelSerializer):
    class Meta:
        model = MessageCanvas
        fields = [
            'id', 'title', 'summary', 'html', 'byte_size', 'design_width',
            'version', 'revises', 'created_at',
        ]
        read_only_fields = fields
