"""`TranscriptRenderer` — the stretch about to be folded, as plain text
for the summariser to read.

Deliberately viewer-agnostic. Every speaker is named — "Tobi
Sholanke", "Naledi" — rather than labelled relative to whoever is
asking ("you", "the teammate"), because one checkpoint is replayed by
every agent in the conversation. A brief saying "you agreed to X"
would be read by the next agent as its own commitment.

Tool traffic is reduced to a one-line note. What a tool was asked to
do and whether it worked is worth keeping; the JSON payload and the
result body are the bulk of the tokens and rarely carry meaning once
the outcome is known.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.ai.models import MessageRole
from apps.ai.framework.runner.history_serializer.gap_marker import GapMarker
from apps.ai.framework.runner.history_serializer.persona_label import PersonaLabel

if TYPE_CHECKING:
    from apps.ai.models import Message


class TranscriptRenderer:
    #: Ceiling on the rendered transcript. ~150k tokens, so the fold
    #: itself can never be the call that overflows the window. Trimmed
    #: oldest-first: the older half is the part most likely already
    #: covered by the previous checkpoint.
    MAX_CHARS: int = 600_000

    #: Per-message ceiling, so one pasted log can't consume the whole
    #: allowance and push out fifty real turns.
    MAX_MESSAGE_CHARS: int = 8_000

    def __init__(self, messages: 'list[Message]') -> None:
        self._messages = messages

    def render(self) -> str:
        lines: list[str] = []
        gaps = GapMarker()
        for message in self._messages:
            silence = gaps.advance(message.created_at)
            body = self._body(message)
            if not body:
                continue
            if silence:
                lines.append(silence)
            lines.append(f'{self._speaker(message)}: {body}')
        return self._trim('\n\n'.join(lines))

    @classmethod
    def _trim(cls, text: str) -> str:
        if len(text) <= cls.MAX_CHARS:
            return text
        return (
            '[the oldest part of this stretch was dropped to fit; the '
            'brief above still covers it]\n\n' + text[-cls.MAX_CHARS:]
        )

    @classmethod
    def _body(cls, message: 'Message') -> str:
        parts = [
            rendered
            for block in (message.content_blocks or [])
            if (rendered := cls._block(block))
        ]
        body = '\n'.join(parts).strip()
        if len(body) > cls.MAX_MESSAGE_CHARS:
            body = body[: cls.MAX_MESSAGE_CHARS] + ' […]'
        return body

    @staticmethod
    def _block(block: Any) -> str:
        if not isinstance(block, dict):
            return ''
        kind = block.get('type')
        if kind == 'text':
            return (block.get('text') or '').strip()
        if kind == 'tool_use':
            return f'(used the {block.get("name") or "unknown"} tool)'
        if kind == 'tool_result':
            return '(tool failed)' if block.get('is_error') else '(tool returned)'
        if kind in ('image', 'document'):
            return '(attached a file)'
        return ''

    @staticmethod
    def _speaker(message: 'Message') -> str:
        if message.sender_user_id:
            user = message.sender_user
            first = (getattr(user, 'first_name', '') or '').strip()
            last = (getattr(user, 'last_name', '') or '').strip()
            name = f'{first} {last}'.strip()
            return name or (getattr(user, 'email', '') or 'A user')
        run = message.produced_by_run
        name = PersonaLabel.for_slug(
            getattr(run, 'agent_slug', '') if run else '',
        )
        if name:
            return name
        return 'Assistant' if message.role == MessageRole.ASSISTANT else 'User'
