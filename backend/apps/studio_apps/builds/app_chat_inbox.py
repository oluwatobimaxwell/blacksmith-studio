"""`AppChatInbox` — a running chat's inbox, each message handed to the agent with what it is told of an app added to
the chat since its last one, the app's folder brought in first. Anything else is the inbox's own."""

from __future__ import annotations

from collections.abc import Callable
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from apps.studio_apps.builds.app_chat_work import AppChatWork
    from services.developer.claude_code.inbox import SessionInbox
    from services.developer.claude_code.inbox_message import InboxMessage
    from services.developer.container import AgentSandbox

__all__ = ['AppChatInbox']


class AppChatInbox:
    def __init__(
        self, inbox: SessionInbox, work: AppChatWork, box: AgentSandbox, *, say: Callable[[str], None]
    ) -> None:
        self._inbox = inbox
        self._work = work
        self._box = box
        self._say = say

    def waiting(self) -> list[InboxMessage]:
        messages = self._inbox.waiting()
        if not messages:
            return messages
        told = self._work.ready_added(self._box, say=self._say)
        if not told:
            return messages
        first = messages[0]
        return [first._replace(text=f'{first.text}{told}', said=first.said or first.text), *messages[1:]]

    def __getattr__(self, name: str) -> Any:
        return getattr(self._inbox, name)
