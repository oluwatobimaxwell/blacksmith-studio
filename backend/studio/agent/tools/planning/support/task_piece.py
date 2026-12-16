"""`TaskPiece` — one of the smaller tickets a ticket is split into."""

from __future__ import annotations

from pydantic import Field

from studio.agent.tools.base import ToolArguments

__all__ = ['TaskPiece']


class TaskPiece(ToolArguments):
    title: str = Field(max_length=200)
    description: str
