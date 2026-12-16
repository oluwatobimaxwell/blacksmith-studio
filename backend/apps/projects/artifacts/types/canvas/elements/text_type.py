"""`TextType` — words with no box: a title, a summary, a line in the margin."""

from __future__ import annotations

from typing import ClassVar

from apps.projects.artifacts.types.canvas.elements.canvas_element_type import CanvasElementType

__all__ = ['TextType']


class TextType(CanvasElementType):
    name: ClassVar[str] = 'text'
    use: ClassVar[str] = 'words with no box, such as the title (`size` `title`) and a one-line summary'
    fields: ClassVar[tuple[str, ...]] = ('text', 'size', 'wrap', 'textAlign', 'locked')
    required: ClassVar[tuple[str, ...]] = ('text',)
