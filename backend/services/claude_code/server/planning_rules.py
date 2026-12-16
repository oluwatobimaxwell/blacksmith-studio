"""`PlanningRules` — what may run while the agent is planning, the one owner of that decision.

Plan mode sends edits and the allowed MCP tools to the gate rather than running them: tools that only read go on (the
studio's own that declare it, and connector tools marked read-only), everything else is refused until the plan is
approved. It does not hold back allowed shell commands, so `CommandGuard` asks here too: only commands that read run.
"""
from __future__ import annotations

from typing import Any, Iterable

from services.claude_code.server.plan_mode import PlanMode
from services.claude_code.server.read_only_command import ReadOnlyCommand

__all__ = ['PlanningRules']


class PlanningRules:
    def __init__(self, plan: PlanMode | None, read_only: Iterable[str] = ()) -> None:
        self._plan = plan
        #: The MCP tools that only read, by the names the CLI calls them.
        self._read_only = frozenset(read_only)

    @property
    def is_planning(self) -> bool:
        return self._plan is not None and self._plan.is_on

    def decide(self, tool_name: str, tool_input: dict[str, Any]) -> Any:
        """For a call plan mode sent to the gate."""
        from claude_agent_sdk import PermissionResultAllow, PermissionResultDeny

        if tool_name in self._read_only:
            return PermissionResultAllow(updated_input=tool_input)
        return PermissionResultDeny(message=PlanMode.CHANGE_NOTHING)

    def command_refusal(self, command: str) -> str | None:
        """Why a shell command may not run now, or None when it may."""
        if not self.is_planning or ReadOnlyCommand.allows(command):
            return None
        return PlanMode.CHANGE_NOTHING
