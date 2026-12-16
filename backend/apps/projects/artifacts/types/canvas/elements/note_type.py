"""`NoteType` — a sticky note: a square card in a colour, with words from its top left."""

from __future__ import annotations

from typing import ClassVar

from apps.projects.artifacts.types.canvas.elements.canvas_element_type import CanvasElementType

__all__ = ['NoteType']


class NoteType(CanvasElementType):
    name: ClassVar[str] = 'note'
    use: ClassVar[str] = 'a sticky note saying why; give `about` to put it beside what it remarks on'
    fields: ClassVar[tuple[str, ...]] = ('color', 'tint', 'text', 'size', 'textAlign', 'w', 'h', 'locked')
