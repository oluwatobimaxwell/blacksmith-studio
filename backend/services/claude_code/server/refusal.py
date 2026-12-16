"""`Refusal` — no answer to a call that waited on the developer: they skipped it, or stopped the reply. The call is
refused with why, for the agent, and a stop ends the reply with it."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

__all__ = ['Refusal']


@dataclass(frozen=True)
class Refusal:
    message: str
    interrupts: bool = False

    STOPPED = 'The developer stopped the reply.'

    @classmethod
    def stopped(cls) -> 'Refusal':
        return cls(cls.STOPPED, interrupts=True)

    def result(self, asked: dict[str, Any]) -> Any:
        from claude_agent_sdk import PermissionResultDeny

        return PermissionResultDeny(message=self.message, interrupt=self.interrupts)

    def detail(self) -> dict[str, Any]:
        """As the `answered` event, and the trail, keep it."""
        return {'skipped': True}
