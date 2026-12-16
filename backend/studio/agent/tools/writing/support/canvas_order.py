"""`CanvasOrder` — what the agent brings to the front of a board and sends to the back, as people do from an
element's menu."""

from __future__ import annotations

from pydantic import Field

from studio.agent.tools.base import ToolArguments

__all__ = ['CanvasOrder']


class CanvasOrder(ToolArguments):
    front: list[str] = Field(
        default_factory=list, description='Ids to draw over everything else, such as a label over a picture.'
    )
    back: list[str] = Field(
        default_factory=list, description='Ids to draw under everything else, such as a backdrop shape.'
    )
