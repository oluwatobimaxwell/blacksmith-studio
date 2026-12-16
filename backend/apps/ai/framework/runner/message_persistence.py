"""`MessagePersister` — owns every write to `Message` rows for one
agent turn.

The conversation's `last_message_at` watermark is maintained by
`Message.save()` itself, so the persister just creates rows.

Each `append_*` runs in its own transaction so partial failure of
the agent loop still leaves consistent rows."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from django.db import transaction

from apps.ai.models import Conversation, Message, MessageRole
from apps.ai.framework.runner.canvas_extractor import CanvasExtractor
from apps.ai.framework.runner.closing_turns import ClosingTurns

if TYPE_CHECKING:
    from apps.users.models import CustomUser

    from apps.ai.models import AgentRun


class MessagePersister:
    def __init__(
        self,
        conversation: Conversation,
        run: 'AgentRun',
        user: 'CustomUser',
        *,
        canvas_extractor: CanvasExtractor | None = None,
    ) -> None:
        self._conversation = conversation
        self._run = run
        self._user = user
        self._canvas_extractor = canvas_extractor or CanvasExtractor()
        # The tools this run has called, so the closing turn only pays
        # for an adoption query when there is something to adopt. One
        # persister per run, so this holds across the tool loop.
        self._called_tools: set[str] = set()

    @transaction.atomic
    def append_user(self, content_blocks: list[dict[str, Any]]) -> Message:
        return Message.objects.create(
            conversation=self._conversation,
            role=MessageRole.USER,
            content_blocks=content_blocks,
            sender_user=self._user,
            produced_by_run=None,
        )

    @transaction.atomic
    def append_assistant(
        self,
        content_blocks: list[dict[str, Any]],
        *,
        stop_reason: str,
        input_tokens: int,
        output_tokens: int,
    ) -> Message:
        self._called_tools |= {block.get('name') for block in content_blocks if block.get('type') == 'tool_use'}
        # Canvas documents are hoisted onto their own rows before the
        # blocks are written — left inline they would be replayed to
        # the model on every subsequent turn.
        extracted = self._canvas_extractor.extract(
            content_blocks,
            conversation=self._conversation,
            was_truncated=stop_reason == 'max_tokens',
            # Only asked when there is a canvas to judge: most turns
            # carry none, and this is a query per assistant message.
            already_rendered=(
                CanvasExtractor.has_canvas(content_blocks)
                and self._run_has_canvas()
            ),
        )
        message = Message.objects.create(
            conversation=self._conversation,
            role=MessageRole.ASSISTANT,
            content_blocks=extracted.blocks,
            sender_user=None,
            produced_by_run=self._run,
            stop_reason=stop_reason,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
        )
        self._canvas_extractor.persist(message, extracted.canvases)
        # What a tool writes lands on the turn that *called* it, which
        # is usually thinking and nothing the reader sees. Moved to the
        # turn the reader is left looking at; anything else is a step on
        # the way to it.
        if stop_reason not in ('tool_use', 'pause_turn'):
            ClosingTurns.close(self._run, message, called_tools=self._called_tools)
        self._notify_assistant_posted(message)
        return message

    def _run_has_canvas(self) -> bool:
        """Whether this run has already put a view on screen this turn.

        This turn: since the last message that was not this run's own —
        the reader's, or another agent's. A run lives as long as the
        conversation, so "ever" would refuse every redraw the reader
        asks for after the first, and tell the model its new view was
        on screen when nothing was.

        Asked of the rows rather than kept in memory, because a run's
        turns are separate calls into the persister and the tool loop
        does not carry state between them.
        """
        from apps.ai.models import MessageCanvas

        turn_started = (
            Message.objects.filter(conversation=self._conversation)
            .exclude(produced_by_run=self._run)
            .order_by('-created_at')
            .values_list('created_at', flat=True)
            .first()
        )
        canvases = MessageCanvas.objects.filter(
            message__produced_by_run=self._run,
        )
        if turn_started is not None:
            canvases = canvases.filter(message__created_at__gt=turn_started)
        return canvases.exists()

    @staticmethod
    def _notify_assistant_posted(message: Message) -> None:
        """Fire any notifications the channel/DM domain owes the
        apprentice off the back of an assistant reply (mentions,
        digest debounce). Wrapped here so the runner stays focused
        on the agent loop."""
        try:
            from apps.notifications.services import MessagingNotifier
            MessagingNotifier().notify_assistant_posted(message)
        except Exception:  # noqa: BLE001 — notifications must never
            # break the runner. Worst case: a mention isn't fired.
            import logging
            logging.getLogger(__name__).exception(
                'MessagingNotifier raised — swallowing so the agent '
                'turn still commits',
            )

    @transaction.atomic
    def append_tool_results(
        self, tool_result_blocks: list[dict[str, Any]],
    ) -> Message:
        """Tool results travel back to the model as a `user` role message
        per Anthropic's protocol, but they were produced by *this run*
        (not a human), so we record `produced_by_run` and leave
        `sender_user` empty."""
        return Message.objects.create(
            conversation=self._conversation,
            role=MessageRole.USER,
            content_blocks=tool_result_blocks,
            sender_user=None,
            produced_by_run=self._run,
        )
