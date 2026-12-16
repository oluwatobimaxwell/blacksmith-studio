"""`ContainerType` — a group: a titled area drawn behind what is placed `in` it, which moves with it."""

from __future__ import annotations

from typing import ClassVar

from apps.projects.artifacts.types.canvas.elements.canvas_element_type import CanvasElementType

__all__ = ['ContainerType']


class ContainerType(CanvasElementType):
    name: ClassVar[str] = 'container'
    use: ClassVar[str] = 'a group: a titled area round the elements placed `in` it, sized round them'
    fields: ClassVar[tuple[str, ...]] = ('title', 'color', 'tint', 'w', 'h', 'locked')
    is_joinable: ClassVar[bool] = False
    holds: ClassVar[bool] = True
    worded: ClassVar[tuple[str, ...]] = ('title',)
