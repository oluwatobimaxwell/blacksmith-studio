"""`SessionInbox` — what somebody has said to a running agent.

A running session can be written to. Whoever holds the run hands the
transport one of these; the transport asks it what is waiting while
the session streams, passes each message in, and says which arrived.
Messages it could not pass in stay waiting, for the next session.
Answers to the agent's questions go the same way, to the question
waiting on them inside the reply.
"""

from __future__ import annotations

from typing import Protocol

from services.developer.claude_code.inbox_answer import InboxAnswer
from services.developer.claude_code.inbox_message import InboxMessage
from services.developer.claude_code.sent_file import SentFile

__all__ = ['SessionInbox']


class SessionInbox(Protocol):
    def waiting(self) -> list[InboxMessage]:
        """Each message not yet handed over, oldest first."""
        ...

    def opening_files(self) -> list[SentFile]:
        """The files sent with the messages the session opened on."""
        ...

    def delivered(self, message_id: str) -> None:
        """The session took this one."""
        ...

    def answers(self) -> list[InboxAnswer]:
        """Each answer to a question of the agent's, not yet handed over."""
        ...

    def answer_handed_over(self, question: str) -> None:
        """The session took the answer to `question`, or will never take one: it is no longer waiting."""
        ...

    def take_interrupt(self) -> bool:
        """Whether somebody asked the reply in progress to stop, since last asked."""
        ...

    def take_end(self) -> bool:
        """Whether somebody asked the session to end, since last asked. Once only."""
        ...
