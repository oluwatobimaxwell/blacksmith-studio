"""Stand-ins for the SDK's permission results, which the backend image does not install: the gate's tests read what
it decided off these."""

from __future__ import annotations

import asyncio
import threading
from dataclasses import dataclass, field
from types import SimpleNamespace
from typing import Any
from unittest import mock

from services.claude_code.server.sessions import Session


@dataclass
class Allow:
    updated_input: dict[str, Any] | None = None


@dataclass
class Deny:
    message: str = ''
    interrupt: bool = False


SDK = SimpleNamespace(PermissionResultAllow=Allow, PermissionResultDeny=Deny)


@dataclass
class Asking:
    """A session's loop for a gate to wait in, and what the gate emitted."""

    session: Session
    events: list = field(default_factory=list)


def in_loop(script):
    async def go():
        return await script(Asking(Session(asyncio.get_running_loop())))

    with mock.patch.dict('sys.modules', {'claude_agent_sdk': SDK}):
        return asyncio.run(go())


async def until_open(session: Session) -> None:
    while not session.questions.is_open:
        await asyncio.sleep(0.01)


def from_another_thread(call) -> None:
    thread = threading.Thread(target=call)
    thread.start()
    thread.join()
