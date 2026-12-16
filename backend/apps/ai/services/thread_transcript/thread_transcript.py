"""`ThreadTranscript` — what was said in a thread, in order, whether written
in it or spoken on its calls."""

from __future__ import annotations

from apps.ai.services.thread_transcript.thread_line import ThreadLine

__all__ = ['ThreadTranscript']


class ThreadTranscript:
    def __init__(self, conversation) -> None:
        self.conversation = conversation

    def lines(self, *, medium: str | None = None) -> list[ThreadLine]:
        """In order. `medium` keeps only `chat` or `voice` lines, and reads
        only what it keeps."""
        if self.conversation is None:
            return []
        written = self._written() if medium in (None, 'chat') else []
        spoken = self._spoken() if medium in (None, 'voice') else []
        return sorted([*written, *spoken], key=lambda line: line.at)

    def as_text(self, names: dict[str, str], *, medium: str | None = None, mark_spoken: bool = False) -> str:
        """One paragraph per line, its speaker named by `names` (keyed
        `person` and `agent`), spoken lines marked when asked."""
        return '\n\n'.join(
            f'{names[line.speaker]}{" (spoken)" if mark_spoken and line.medium == "voice" else ""}: {line.text}'
            for line in self.lines(medium=medium)
        )

    def _written(self) -> list[ThreadLine]:
        from apps.ai.models import MessageRole

        lines = []
        messages = self.conversation.messages.filter(role__in=[MessageRole.USER, MessageRole.ASSISTANT])
        for message in messages.order_by('created_at'):
            text = ' '.join(
                (block.get('text') or '').strip() for block in message.content_blocks or [] if block.get('type') == 'text'
            ).strip()
            if text:
                speaker = 'person' if message.role == MessageRole.USER else 'agent'
                lines.append(ThreadLine(speaker, text, message.created_at, 'chat'))
        return lines

    def _spoken(self) -> list[ThreadLine]:
        from apps.ai.models import CallTurn, CallTurnRole

        turns = CallTurn.objects.filter(call__conversation=self.conversation).order_by('created_at')
        return [
            ThreadLine('person' if turn.role == CallTurnRole.USER else 'agent', turn.text.strip(), turn.created_at, 'voice')
            for turn in turns if (turn.text or '').strip()
        ]
