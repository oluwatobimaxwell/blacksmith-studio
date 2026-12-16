"""`ArrowType` — a line from one element to another, with words on it; it follows what it joins."""

from __future__ import annotations

from typing import Any, ClassVar

from apps.projects.artifacts.types.canvas.elements.canvas_element_type import CanvasElementType

__all__ = ['ArrowType']


class ArrowType(CanvasElementType):
    name: ClassVar[str] = 'arrow'
    use: ClassVar[str] = 'joins `from` one element `to` another, with a few words as its `label`'
    fields: ClassVar[tuple[str, ...]] = (
        'from',
        'to',
        'fromSide',
        'toSide',
        'label',
        'head',
        'route',
        'color',
        'pattern',
        'weight',
        'animated',
        'locked',
    )
    required: ClassVar[tuple[str, ...]] = ('from', 'to')
    is_joinable: ClassVar[bool] = False
    is_placed: ClassVar[bool] = False
    worded: ClassVar[tuple[str, ...]] = ('label',)

    def outline(self, element: dict[str, Any]) -> str:
        words = self.words(element)
        return f'arrow {element.get("from", "?")} → {element.get("to", "?")}{f": {words}" if words else ""}'
