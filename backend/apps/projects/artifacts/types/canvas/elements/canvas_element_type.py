"""`CanvasElementType` — one type of element on the new board, as the backend knows it: the fields it takes, those it
must have, whether arrows may join it and whether it holds others; its words for search, and the line the agent reads
for it."""

from __future__ import annotations

from typing import Any, ClassVar

from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.artifacts.types.canvas.canvas_fields import CanvasFields

__all__ = ['CanvasElementType']


class CanvasElementType:
    name: ClassVar[str]
    #: When to use it, as the agent's tool says.
    use: ClassVar[str]
    fields: ClassVar[tuple[str, ...]]
    required: ClassVar[tuple[str, ...]] = ()
    #: Whether an arrow may join it.
    is_joinable: ClassVar[bool] = True
    #: Whether others are placed `in` it.
    holds: ClassVar[bool] = False
    #: Whether it has a place of its own: a cell, or `x` and `y`. An arrow follows what it joins.
    is_placed: ClassVar[bool] = True
    #: Whether the agent may add one; people may draw any type.
    is_added_by_agent: ClassVar[bool] = True
    #: The fields its words are in, in the order they are read.
    worded: ClassVar[tuple[str, ...]] = ('text',)

    def checked(self, element_id: str, given: dict[str, Any], *, is_new: bool) -> dict[str, Any]:
        """Its own fields of `given`, each checked; a new one must have those it requires."""
        for key, value in given.items():
            field = CanvasFields.of(key) if key in self.fields else None
            if field is None:
                takes = ', '.join(f'`{name}`' for name in self.fields)
                raise ArtifactRefused(f'`{element_id}`: a {self.name} has no `{key}`. It takes {takes}.')
            if not field.accepts(value):
                raise ArtifactRefused(f'`{element_id}`: `{key}` is {field.takes}.')
        missing = [key for key in self.required if key not in given] if is_new else []
        if missing:
            raise ArtifactRefused(f'`{element_id}`: a {self.name} needs its `{missing[0]}`.')
        return given

    def words(self, element: dict[str, Any]) -> str:
        """Its words, for search and for the agent."""
        return ' '.join(str(element[key]) for key in self.worded if isinstance(element.get(key), str))

    def outline(self, element: dict[str, Any]) -> str:
        """The line the agent reads for it, after its id."""
        details = ', '.join(str(element[key]) for key in ('kind', 'color') if element.get(key))
        words = self.words(element)
        return f'{self.name}{f" ({details})" if details else ""}{f": {words}" if words else ""}'
