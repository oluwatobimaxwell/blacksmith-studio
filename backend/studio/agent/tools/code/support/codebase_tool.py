"""`CodebaseTool` — what every code tool that reads the project's checkout runs first: finding it."""

from __future__ import annotations

from abc import abstractmethod

from pydantic import BaseModel

from apps.projects.services.codebase_locator import CodebaseLocator
from apps.projects.services.codebase_unavailable import CodebaseUnavailable

from studio.agent.tools.base import StudioContext, StudioTool, Surface, ToolResult, checked

__all__ = ['CodebaseTool']


class CodebaseTool(StudioTool):
    #: The code session reads the repository itself.
    surfaces = frozenset({Surface.CHAT})
    @abstractmethod
    @checked
    def act(self, ctx: StudioContext, args: BaseModel, found: ToolResult) -> ToolResult:
        """Finds the project's checkout: ok with its `root`, for the tool and not the chat, or why it cannot be read.
        A code tool calls this first and reads in the root it gives."""
        location = CodebaseLocator.resolve(ctx.project)
        if isinstance(location, CodebaseUnavailable):
            return ToolResult.refused(location.reason, location.message)
        return ToolResult.ok(root=location)
