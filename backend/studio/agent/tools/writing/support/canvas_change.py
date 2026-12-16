"""`CanvasChange` — an element on a board in the new format to change, by its id: the fields to set, or where it
moves."""

from __future__ import annotations

from pydantic import Field

from studio.agent.tools.writing.support.canvas_look import CanvasLook

__all__ = ['CanvasChange']


class CanvasChange(CanvasLook):
    id: str = Field(description='Its id, from reading the board.')
    x: float | None = Field(default=None, description='With `y`, moves it.')
    y: float | None = Field(default=None, description='With `x`, moves it.')
