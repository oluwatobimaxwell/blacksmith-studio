"""`BoardCommentRules` — a whiteboard's thread points at one element, by its id, or at a spot on the board, by its scene
point. The agent answers it by changing the board itself, so a board takes no suggested changes."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.projects.artifacts.comment_rules import CommentRules
from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.artifacts.types.canvas.board_number import BoardNumber

if TYPE_CHECKING:
    from apps.projects.models import ArtifactThread

__all__ = ['BoardCommentRules']


class BoardCommentRules(CommentRules):
    MAX_ID = 64

    def anchor(self, anchor: dict[str, Any], quote: str) -> dict[str, Any]:
        element_id = anchor.get('element_id')
        if isinstance(element_id, str) and 0 < len(element_id) <= self.MAX_ID:
            return {'element_id': element_id}
        x, y = anchor.get('x'), anchor.get('y')
        if BoardNumber.is_one(x) and BoardNumber.is_one(y):
            return {'x': round(float(x), 1), 'y': round(float(y), 1)}
        raise ArtifactRefused('A comment on a whiteboard points at one of its elements or at a spot on it.')

    def change(self, thread: 'ArtifactThread', change: dict[str, Any]) -> dict[str, Any]:
        raise ArtifactRefused(
            'A whiteboard takes no suggested changes: change the board with `write_board`, then say what you did '
            'with `reply_to_comment`.'
        )
