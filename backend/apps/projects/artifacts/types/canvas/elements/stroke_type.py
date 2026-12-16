"""`StrokeType` — a line drawn by hand with the pen: its points from where it starts, its colour and pen width. People
and the agent may both draw one."""

from __future__ import annotations

from typing import Any, ClassVar

from apps.projects.artifacts.types.canvas.elements.canvas_element_type import CanvasElementType

__all__ = ['StrokeType']


class StrokeType(CanvasElementType):
    name: ClassVar[str] = 'stroke'
    use: ClassVar[str] = (
        'a line drawn by hand, as with the pen: a circle round something, an underline, a tick or a sketch; give its '
        '`points` and its `x` and `y`'
    )
    fields: ClassVar[tuple[str, ...]] = ('points', 'width', 'color', 'locked')
    required: ClassVar[tuple[str, ...]] = ('points',)
    is_joinable: ClassVar[bool] = False
    worded: ClassVar[tuple[str, ...]] = ()

    def outline(self, element: dict[str, Any]) -> str:
        return f'stroke drawn by hand{f" ({element['color']})" if element.get("color") else ""}'
