"""`TableType` — rows and columns of words, the first row the header."""

from __future__ import annotations

from typing import Any, ClassVar

from apps.projects.artifacts.types.canvas.elements.canvas_element_type import CanvasElementType

__all__ = ['TableType']


class TableType(CanvasElementType):
    name: ClassVar[str] = 'table'
    use: ClassVar[str] = 'rows and columns of a few words each, the first row the header, for comparisons and plans'
    fields: ClassVar[tuple[str, ...]] = ('rows', 'widths', 'color', 'tint', 'locked')
    required: ClassVar[tuple[str, ...]] = ('rows',)
    worded: ClassVar[tuple[str, ...]] = ()

    def words(self, element: dict[str, Any]) -> str:
        rows = element.get('rows') if isinstance(element.get('rows'), list) else []
        return '\n'.join(' | '.join(str(cell) for cell in row) for row in rows if isinstance(row, list))

    def outline(self, element: dict[str, Any]) -> str:
        rows = element.get('rows') if isinstance(element.get('rows'), list) else []
        header = rows[0] if rows and isinstance(rows[0], list) else []
        return f'table, {len(rows)} rows: {" | ".join(str(cell) for cell in header)}'
