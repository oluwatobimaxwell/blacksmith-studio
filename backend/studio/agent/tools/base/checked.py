"""`checked` — a tool's `act` that runs its parent's `act` first: the base's needs and permissions, and whatever a
shared base finds (the checkout, the open editor). A refusal there is the tool's answer, and its own work never runs;
otherwise the work gets the parent's answer as `found`."""

from __future__ import annotations

from functools import partial, update_wrapper
from typing import TYPE_CHECKING, Any, Callable

if TYPE_CHECKING:
    from studio.agent.tools.base.studio_tool import StudioTool
    from studio.agent.tools.base.tool_result import ToolResult

__all__ = ['checked']


class checked:  # noqa: N801 — a decorator, named as one
    def __init__(self, act: Callable[..., ToolResult]) -> None:
        self.act = act
        update_wrapper(self, act)

    def __set_name__(self, owner: type[StudioTool], name: str) -> None:
        self.owner = owner
        self.name = name

    @property
    def __isabstractmethod__(self) -> bool:
        return getattr(self.act, '__isabstractmethod__', False)

    @__isabstractmethod__.setter
    def __isabstractmethod__(self, value: bool) -> None:
        self.act.__isabstractmethod__ = value

    def __get__(self, tool: StudioTool | None, owner: type[StudioTool]) -> Any:
        return self if tool is None else partial(self.run, tool)

    def run(self, tool: StudioTool, ctx: Any, args: Any) -> ToolResult:
        found = getattr(super(self.owner, tool), self.name)(ctx, args)
        if not found.is_ok:
            return found
        return self.act(tool, ctx, args, found)
