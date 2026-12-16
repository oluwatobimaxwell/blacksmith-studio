"""`CanvasElementTypes` — the element types of the new board, by name: what the agent may add, and what a saved board
may hold."""

from __future__ import annotations

from typing import ClassVar

from apps.projects.artifacts.types.canvas.elements.arrow_type import ArrowType
from apps.projects.artifacts.types.canvas.elements.canvas_element_type import CanvasElementType
from apps.projects.artifacts.types.canvas.elements.container_type import ContainerType
from apps.projects.artifacts.types.canvas.elements.image_type import ImageType
from apps.projects.artifacts.types.canvas.elements.note_type import NoteType
from apps.projects.artifacts.types.canvas.elements.shape_type import ShapeType
from apps.projects.artifacts.types.canvas.elements.stroke_type import StrokeType
from apps.projects.artifacts.types.canvas.elements.table_type import TableType
from apps.projects.artifacts.types.canvas.elements.text_type import TextType

__all__ = ['CanvasElementTypes']


class CanvasElementTypes:
    _types: ClassVar[dict[str, CanvasElementType]] = {
        kind.name: kind
        for kind in (
            ShapeType(),
            TextType(),
            NoteType(),
            ArrowType(),
            ContainerType(),
            TableType(),
            StrokeType(),
            ImageType(),
        )
    }

    @classmethod
    def of(cls, name: object) -> CanvasElementType | None:
        return cls._types.get(name) if isinstance(name, str) else None

    @classmethod
    def names(cls) -> tuple[str, ...]:
        return tuple(cls._types)

    @classmethod
    def agent_names(cls) -> tuple[str, ...]:
        """The types the agent may add."""
        return tuple(name for name, kind in cls._types.items() if kind.is_added_by_agent)

    @classmethod
    def described(cls) -> str:
        """The types the agent may add, as its tool lists them."""
        return '; '.join(f'`{name}`: {cls._types[name].use}' for name in cls.agent_names())
