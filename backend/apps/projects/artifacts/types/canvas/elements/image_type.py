"""`ImageType` — a picture people put on the board, its file in the bucket by its upload. The agent may move, lock or
remove one but never adds one."""

from __future__ import annotations

from typing import Any, ClassVar

from apps.projects.artifacts.types.canvas.elements.canvas_element_type import CanvasElementType

__all__ = ['ImageType']


class ImageType(CanvasElementType):
    name: ClassVar[str] = 'image'
    use: ClassVar[str] = 'a picture people put on the board'
    fields: ClassVar[tuple[str, ...]] = ('w', 'h', 'locked')
    is_added_by_agent: ClassVar[bool] = False
    worded: ClassVar[tuple[str, ...]] = ()

    def outline(self, element: dict[str, Any]) -> str:
        return 'picture'
