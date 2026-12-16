"""`ShapeType` — a box of one of the kinds, filled with a colour, with words inside it."""

from __future__ import annotations

from typing import ClassVar

from apps.projects.artifacts.types.canvas.elements.canvas_element_type import CanvasElementType

__all__ = ['ShapeType']


class ShapeType(CanvasElementType):
    name: ClassVar[str] = 'shape'
    use: ClassVar[str] = 'a box: a part, a step, a question; `kind` gives its outline'
    fields: ClassVar[tuple[str, ...]] = (
        'kind',
        'color',
        'text',
        'size',
        'textAlign',
        'tint',
        'hollow',
        'w',
        'h',
        'locked',
    )
