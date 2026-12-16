"""`Permission` — who may use a studio tool: a capability the person must hold on the project, and what the agent
reads when they do not."""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from studio.agent.tools.base.studio_context import StudioContext

__all__ = ['Permission']


@dataclass(frozen=True)
class Permission:
    #: The capability slug the person must hold on the project.
    capability: str
    #: What the agent reads when the person is denied.
    refusal: str

    def allows(self, ctx: StudioContext) -> bool:
        return ctx.holds(self.capability)
