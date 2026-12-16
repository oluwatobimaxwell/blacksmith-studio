"""`DesignDrawing` — a design note's drawing layers, checked before they are kept."""

from __future__ import annotations

import json
from typing import Any

__all__ = ['DesignDrawing']


class DesignDrawing:
    """The server keeps the layers as the studio drew them and only checks their outline: a size in pixels and a list
    of shapes, small enough to store."""

    MAX_SIDE = 10_000
    MAX_SHAPES = 500
    MAX_BYTES = 256 * 1024

    @classmethod
    def refusal(cls, drawing: Any) -> str:
        """Why the drawing cannot be kept, or '' when it can."""
        if not isinstance(drawing, dict):
            return 'The drawing did not come through whole. Draw it again.'
        width, height, shapes = drawing.get('width'), drawing.get('height'), drawing.get('shapes')
        if not all(isinstance(side, int) and 0 < side <= cls.MAX_SIDE for side in (width, height)):
            return 'The drawing has no size the picture can have.'
        if not isinstance(shapes, list) or len(shapes) > cls.MAX_SHAPES:
            return f'A drawing holds at most {cls.MAX_SHAPES} shapes.'
        if len(json.dumps(drawing)) > cls.MAX_BYTES:
            return 'The drawing is too large to keep. Use fewer pen strokes.'
        return ''
