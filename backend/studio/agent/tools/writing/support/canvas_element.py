"""`CanvasElement` — one element the agent adds to a board in the new format: its id and type, the fields its type
keeps, and where it goes."""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from apps.projects.artifacts.types.canvas.elements import CanvasElementTypes
from studio.agent.tools.writing.support.canvas_look import CanvasLook

__all__ = ['CanvasElement']


class CanvasElement(CanvasLook):
    id: str = Field(
        max_length=64, description='An id of your own for it, such as `api`: arrows, `in` and `about` name it.'
    )
    type: Literal[*CanvasElementTypes.agent_names()] = Field(
        description=f'What it is. {CanvasElementTypes.described()}.'
    )
    row: int | None = Field(
        default=None,
        description='Its row on the grid, from 0 at the top; give every shape and note of the batch a `row` and `col`. '
        'Boxes in one row line up, so arrows between them run straight.',
    )
    col: int | None = Field(default=None, description='Its column on the grid, from 0 at the left; given with `row`.')
    in_: str | None = Field(default=None, alias='in', description='The id of a container added now that holds it.')
    about: str | None = Field(default=None, description='For a note: the id it remarks on; it is put beside it.')
    x: float | None = Field(default=None, description='Only to place one thing by hand, with `y`.')
    y: float | None = Field(default=None, description='Only to place one thing by hand, with `x`.')
