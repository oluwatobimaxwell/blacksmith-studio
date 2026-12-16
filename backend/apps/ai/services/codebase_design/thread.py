"""`CodebaseDesignThread` — the message a drawn view grows into.

Opens as "reading the frontend", shows the files being read, and ends
as a canvas: the same `render_canvas` block a turn would have written,
so the client renders it, `list_canvases` finds it, and the model sees
its own call on replay — exactly as if it had drawn the view itself.

No `tool_result` row is written for that call. The message this grows
into was opened before the asking turn finished, so the turn's own
closing reply — and anything the reader typed since — sits between the
block and any result written now, and a result that is not in the very
next message is a duplicate once `OrphanToolRepair` has paired the
block. The repair already says the right thing for a canvas: rendered,
on screen, do not draw it again.
"""

from __future__ import annotations

import uuid
from typing import Any, ClassVar

from django.db import transaction

from apps.ai.framework.canvas import CanvasVerdict
from apps.ai.framework.runner.canvas_extractor import (
    CANVAS_TOOL_NAME,
    CanvasExtractor,
)
from apps.ai.services.in_place_message import InPlaceMessage
from apps.ai.services.codebase_design.result import DesignResult

__all__ = ['CodebaseDesignThread']

#: How much of the brief the card being drawn carries as its title.
MAX_DRAWING_TITLE_CHARS = 120


class CodebaseDesignThread(InPlaceMessage):
    """The message a drawn view grows into — and, while it grows, the
    card it will become.

    A view being drawn is shown as a canvas card in a drawing state
    rather than as a sentence: the reader sees the thing that is on its
    way, with what the agent is reading written on it, and the card
    turns into the finished view in place. The block is the
    `render_canvas` shape the client already renders, marked
    `drawing`; the model never sees it as a call — `replay_shape`
    shows it a line of text instead.
    """

    opening: ClassVar[str] = 'Reading the frontend…'
    unavailable: ClassVar[str] = (
        "I couldn't read the codebase to draw that — the repository may "
        'not be reachable right now. Ask me again in a little while.'
    )
    refused: ClassVar[str] = (
        "I drew the view, but it wouldn't run inside the conversation. "
        'Ask me again and I will try a simpler version.'
    )

    def __init__(self, conversation: Any, run: Any = None, *, brief: str = '') -> None:
        super().__init__(conversation, run)
        self._brief = brief.strip()
        self._drawing_id = f'toolu_drawing_{uuid.uuid4().hex}'

    def opening_blocks(self) -> list[dict[str, Any]]:
        return [self._drawing_block('')]

    def _show(self, line: str) -> None:
        self._write([self._drawing_block(line)])

    def _drawing_block(self, progress: str) -> dict[str, Any]:
        title = self._brief[:MAX_DRAWING_TITLE_CHARS] or 'A view of this app'
        return {
            'type': 'tool_use',
            'id': self._drawing_id,
            'name': CANVAS_TOOL_NAME,
            'input': {
                'title': title,
                'drawing': True,
                'progress': progress or self.opening,
            },
        }

    def close_with_canvas(
        self,
        design: DesignResult,
        *,
        sprint_id: str = '',
        task_id: str = '',
        revises: str = '',
    ) -> CanvasVerdict:
        """Put the view in the thread the way a turn would have, or say
        why it could not be. A refused document leaves the message
        open, so the caller can try again or close it with a reason."""
        extractor = CanvasExtractor()
        composed = extractor.compose(
            title=design.title,
            summary=design.summary,
            html=design.html,
            width=design.width,
            sprint_id=sprint_id,
            task_id=task_id,
            revises=revises,
            conversation=self._conversation,
        )
        if composed.canvas is None:
            return composed.verdict

        blocks: list[dict[str, Any]] = []
        if design.reply:
            blocks.append({'type': 'text', 'text': design.reply})
        blocks.append(composed.block)
        # One commit for both writes: the broadcast fires on commit, and
        # a client that fetches the canvas before its row exists gets a
        # 404 for a view it was just told about.
        with transaction.atomic():
            self.close_with_blocks(blocks)
            extractor.persist(self._message, [composed.canvas])
        return composed.verdict
