"""`PlanMode` — whether a session's reply is being planned in Claude Code's plan mode, and switching it.

Plan mode stops edits and the MCP tools that are allowed, and sends them to the gate; it does not stop allowed shell
commands, which `CommandGuard` refuses while planning unless they only read. Approving the plan switches the session
back, and the same reply goes on to build it.
"""
from __future__ import annotations

import asyncio
from typing import Any, Callable

from services.claude_code.server.events import PLANNING, AgentEvent

__all__ = ['PlanMode']


class PlanMode:
    #: Claude Code's own way into plan mode, which the agent is not given.
    ENTER_TOOL = 'EnterPlanMode'

    CHANGE_NOTHING = (
        'You are planning: change nothing until the developer approves the plan. Read what you need, then present '
        'the plan with ExitPlanMode.'
    )

    def __init__(self) -> None:
        self.is_on = False
        self._client: Any = None
        self._emit: Callable[[AgentEvent], None] = lambda event: None
        self._switching: set[asyncio.Task[None]] = set()

    async def enter(self, client: Any, emit: Callable[[AgentEvent], None]) -> None:
        await client.set_permission_mode('plan')
        self._client = client
        self._emit = emit
        self._turn(True)

    def leave_soon(self) -> None:
        """From the gate, on the session's loop, as the plan is approved: planning is over at once, and the session's
        mode switches back as the reply goes on."""
        if not self.is_on:
            return
        self._turn(False)
        task = asyncio.get_running_loop().create_task(self._client.set_permission_mode('default'))
        self._switching.add(task)
        task.add_done_callback(self._switching.discard)

    async def leave(self) -> None:
        """At the end of the reply: the next message starts in the session's own mode."""
        if self.is_on:
            self._turn(False)
            await self._client.set_permission_mode('default')

    def _turn(self, is_on: bool) -> None:
        """Planning started or stopped, and the chat told."""
        self.is_on = is_on
        self._emit(AgentEvent(PLANNING, on=is_on))
