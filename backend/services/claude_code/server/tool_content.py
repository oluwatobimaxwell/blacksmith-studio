"""`ToolContent` — an app tool's answer as the agent reads it: its words, and the picture it came with, if any."""

from __future__ import annotations

import json
from typing import Any

__all__ = ['ToolContent']

#: The type of an answer with a picture, as the app sends it: `{"text", "image": {"media_type", "data"}}`.
SHOWN = 'application/vnd.blacksmith.shown+json'


class ToolContent:
    @staticmethod
    def blocks(text: str, content_type: str = '') -> list[dict[str, Any]]:
        if not content_type.startswith(SHOWN):
            return [{'type': 'text', 'text': text}]
        try:
            answer = json.loads(text)
            image = answer['image']
            picture = {'type': 'image', 'data': image['data'], 'mimeType': image['media_type']}
        except (ValueError, KeyError, TypeError):
            return [{'type': 'text', 'text': text}]
        return [{'type': 'text', 'text': answer.get('text') or 'The picture.'}, picture]
