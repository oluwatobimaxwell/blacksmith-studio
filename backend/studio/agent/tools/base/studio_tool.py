"""`StudioTool` — what every one of the studio agent's tools is: one class that says what it is called, what it takes,
who may use it, whether it changes anything, where it is offered and what it needs. `call` checks all of that before
the tool's own `act` runs; the surface that offers the tool (the chat's agents, the studio session) runs it through
`call`."""

from __future__ import annotations

import inspect
from abc import ABC, abstractmethod
from typing import Any, ClassVar

from pydantic import BaseModel, ValidationError

from studio.agent.tools.base.argument_problems import ArgumentProblems
from studio.agent.tools.base.capability import Capability
from studio.agent.tools.base.checked import checked
from studio.agent.tools.base.effect import Effect
from studio.agent.tools.base.need import Need
from studio.agent.tools.base.permission import Permission
from studio.agent.tools.base.studio_context import StudioContext
from studio.agent.tools.base.surface import Surface
from studio.agent.tools.base.tool_arguments import ToolArguments
from studio.agent.tools.base.tool_registry import ToolRegistry
from studio.agent.tools.base.tool_result import ToolResult
from studio.agent.tools.base.tool_schema import ToolSchema

__all__ = ['StudioTool']


class StudioTool(ABC):
    name: ClassVar[str]
    #: What the agent is told the tool does.
    description: ClassVar[str]
    #: What the tool takes, as a model: its schema is what the agent is shown, and a call is checked against it.
    Arguments: ClassVar[type[BaseModel]] = ToolArguments
    #: What the person must be allowed, all of it, checked in order; none means anyone on the project.
    permissions: ClassVar[list[Permission]] = []
    effect: ClassVar[Effect] = Effect.READ
    surfaces: ClassVar[frozenset[Surface]] = Surface.everywhere()
    #: What must be in place, checked in order; none declared means what the tool's capability needs.
    needs: ClassVar[tuple[Need, ...] | None] = None
    #: Set from the folder the tool sits in.
    capability: ClassVar[Capability | None] = None

    def __init_subclass__(cls, **kwargs: Any) -> None:
        super().__init_subclass__(**kwargs)
        capability = ToolRegistry.capability_of(cls.__module__)
        if capability is None or not hasattr(cls, 'name'):
            return
        if cls._is_abstract():
            raise TypeError(f'{cls.__qualname__} names the tool {cls.name!r} but does not implement `act`.')
        if not isinstance(inspect.getattr_static(cls, 'act'), checked):
            raise TypeError(f'{cls.__qualname__} names the tool {cls.name!r} but its `act` is not `@checked`.')
        cls.capability = capability
        ToolRegistry.add(cls)

    @classmethod
    def _is_abstract(cls) -> bool:
        """Whether a method is still left to write. `__abstractmethods__` is set only once the class is made, after
        this hook has run, so it is worked out here."""
        return any(getattr(getattr(cls, name, None), '__isabstractmethod__', False) for name in dir(cls))

    @classmethod
    def offered(cls) -> bool:
        """Whether the agent is shown the tool at all, such as one behind a setting. A call to it by name, from a
        session before the setting changed, is still read back."""
        return True

    @classmethod
    def needed(cls) -> tuple[Need, ...]:
        """What the tool needs before it acts: its own `needs`, else its capability's."""
        return cls.needs if cls.needs is not None else ToolRegistry.needs_of(cls.capability)

    @abstractmethod
    def act(self, ctx: StudioContext, args: BaseModel) -> ToolResult:
        """What every tool checks before its own work: what must be in place, in order, then each permission. Ok to go
        on, or why not. Every tool's `act` is `@checked`, so this runs first and the tool's own work only when it lets
        it."""
        for need in self.needed():
            if not need.check(ctx):
                return ToolResult.refused(need.reason, need.refusal)
        for permission in self.permissions:
            if not permission.allows(ctx):
                return ToolResult.refused('not_allowed', permission.refusal)
        return ToolResult.ok()

    @classmethod
    def schema(cls) -> dict[str, Any]:
        """The schema the agent is shown, made from `Arguments` each time the tool is offered, so an argument that
        lists what is registered (comment subjects) is current."""
        return ToolSchema.of(cls.Arguments)

    def call(self, ctx: StudioContext, arguments: dict[str, Any]) -> ToolResult:
        """The tool run for this context with these arguments, or the reason it may not be."""
        try:
            args = self.Arguments.model_validate(arguments or {})
        except ValidationError as exc:
            return ToolResult.refused('bad_arguments', ArgumentProblems.describe(exc))
        return self.act(ctx, args)

    def resume(self, ctx: StudioContext, waiting_on: str) -> ToolResult:
        """A waiting answer asked again: once the base's checks still pass, what `again` says now."""
        checks = StudioTool.act(self, ctx, None)
        return checks if not checks.is_ok else self.again(ctx, waiting_on)

    def again(self, ctx: StudioContext, waiting_on: str) -> ToolResult:
        """How what the tool waits on (`ToolResult.waiting`) stands now. Only a tool that waits answers it."""
        return ToolResult.refused('not_waiting', 'This tool waits on nothing. Call it again instead.')
