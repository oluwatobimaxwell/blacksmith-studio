"""`ToolContent` — an app tool's answer as the agent reads it: its fields, and the picture it came with, if any."""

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
        rest = {key: value for key, value in answer.items() if key != 'image'}
        # Every field but the picture, as the app sends any other answer: what the agent reads, and what a card reads
        # of it once the run keeps it.
        return [{'type': 'text', 'text': json.dumps(rest, default=str)}, picture]
