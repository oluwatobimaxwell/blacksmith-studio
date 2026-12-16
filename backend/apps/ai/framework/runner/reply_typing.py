"""`ReplyTyping` — what the agent is writing in a conversation, before
it has finished.

A model call takes seconds, and the reader used to see nothing of it
until the message was saved. Its prose is sent to the conversation as
it is written instead, whole so far each time, and put away with an
empty text once the message it became has been sent in its place.

Sent whole rather than as the tail a ticket's runs show: the reader is
looking at the reply itself, and a reply that loses its opening
sentences as it grows reads as a different message.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from utils.typing_buffer import TypingBuffer

if TYPE_CHECKING:
    from apps.ai.models import AgentRun, Conversation


class ReplyTyping(TypingBuffer):
    def __init__(self, conversation: 'Conversation', run: 'AgentRun') -> None:
        super().__init__(self._announce, max_chars=None)
        self._conversation_id = conversation.pk
        self._run_id = str(run.pk)
        self._agent_slug = run.agent_slug

    def _announce(self, text: str) -> None:
        from apps.realtime_v2 import RealtimeBus

        RealtimeBus.conversation_typing.publish(
            self._conversation_id, 'typing',
            run_id=self._run_id, agent_slug=self._agent_slug, text=text,
        )
