"""`CanvasBoard` — a board in the new format, `{"elements": {id: element}, "order": [id, ...]}`: read and checked as it
is kept, its words for search, and the outline the agent reads of it."""

from __future__ import annotations

from typing import Any

from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.artifacts.types.canvas.elements import CanvasElementTypes
from apps.projects.artifacts.types.canvas.board_number import BoardNumber

__all__ = ['CanvasBoard']


class CanvasBoard:
    #: The box an element sized by its own words counts as, at its corner.
    _UNSIZED = (120.0, 40.0)

    def __init__(self, raw: Any) -> None:
        """`raw` as it is kept; anything else is refused, so what is saved is always a board the editor can open."""
        if (
            not isinstance(raw, dict)
            or not isinstance(raw.get('elements'), dict)
            or not isinstance(raw.get('order'), list)
        ):
            raise ArtifactRefused('A board is `{"elements": {id: element}, "order": [id, ...]}`.')
        elements, order = raw['elements'], raw['order']
        is_text = all(isinstance(element_id, str) for element_id in order)
        if not is_text or sorted(order) != sorted(elements) or len(set(order)) != len(order):
            raise ArtifactRefused("A board's `order` names each of its elements once.")
        for element_id, element in elements.items():
            if not isinstance(element, dict) or element.get('id') != element_id:
                raise ArtifactRefused(f'`{element_id}`: each element is an object with its own `id`.')
            if CanvasElementTypes.of(element.get('type')) is None:
                raise ArtifactRefused(f'`{element_id}`: `type` is one of {", ".join(CanvasElementTypes.names())}.')
            if not (BoardNumber.is_one(element.get('x')) and BoardNumber.is_one(element.get('y'))):
                raise ArtifactRefused(f'`{element_id}`: `x` and `y` are numbers.')
        self.elements: dict[str, dict[str, Any]] = elements
        self.order: list[str] = order

    @classmethod
    def empty(cls) -> CanvasBoard:
        return cls({'elements': {}, 'order': []})

    def content(self) -> dict[str, Any]:
        return {'elements': self.elements, 'order': self.order}

    def picture_uploads(self) -> set[str]:
        """The uploads its pictures show."""
        return {
            str(element['upload'])
            for element in self.elements.values()
            if element.get('type') == 'image' and isinstance(element.get('upload'), str)
        }

    def area_of(self, element_ids: set[str]) -> dict[str, float] | None:
        """The box round those of its elements that have a place, `{x, y, w, h}`; none when none of them do. An element
        sized by its words counts as a small box at its corner."""
        corners = []
        for element_id in element_ids & set(self.elements):
            element = self.elements[element_id]
            x, y = float(element['x']), float(element['y'])
            w = float(element['w']) if BoardNumber.is_one(element.get('w')) else self._UNSIZED[0]
            h = float(element['h']) if BoardNumber.is_one(element.get('h')) else self._UNSIZED[1]
            corners.append((x, y, x + w, y + h))
        if not corners:
            return None
        left, top = min(c[0] for c in corners), min(c[1] for c in corners)
        right, bottom = max(c[2] for c in corners), max(c[3] for c in corners)
        return {'x': left, 'y': top, 'w': right - left, 'h': bottom - top}

    def type_of(self, element_id: str) -> str | None:
        element = self.elements.get(element_id)
        return element['type'] if element else None

    def text(self) -> str:
        """Its words, one element a line in its order, for search."""
        lines = (self._words(element_id) for element_id in self.order)
        return '\n'.join(line for line in lines if line)

    def for_agent(self) -> str:
        """Every element by id, a line each, in its order: what the agent changes and removes by."""
        if not self.order:
            return 'The board is empty.'
        lines = [f'- `{element_id}` {self._outline(element_id)}' for element_id in self.order]
        return 'The board, by element id:\n' + '\n'.join(lines)

    def _words(self, element_id: str) -> str:
        element = self.elements[element_id]
        return CanvasElementTypes.of(element['type']).words(element)

    def _outline(self, element_id: str) -> str:
        element = self.elements[element_id]
        return CanvasElementTypes.of(element['type']).outline(element)
