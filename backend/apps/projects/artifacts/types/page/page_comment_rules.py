"""`PageCommentRules` — a page's thread points at one element on it, by a CSS selector, or at the whole page. The agent
answers it by changing the page itself, so a page takes no suggested changes."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.projects.artifacts.comment_rules import CommentRules
from apps.projects.artifacts.exceptions import ArtifactRefused

if TYPE_CHECKING:
    from apps.projects.models import ArtifactThread

__all__ = ['PageCommentRules']


class PageCommentRules(CommentRules):
    MAX_SELECTOR = 500

    def anchor(self, anchor: dict[str, Any], quote: str) -> dict[str, Any]:
        selector = anchor.get('selector')
        if selector is None and not set(anchor) - {'selector'}:
            return {}
        if isinstance(selector, str) and 0 < len(selector) <= self.MAX_SELECTOR:
            return {'selector': selector}
        raise ArtifactRefused(
            'A comment on a page points at one of its elements, by its selector, or at the whole page.'
        )

    def change(self, thread: 'ArtifactThread', change: dict[str, Any]) -> dict[str, Any]:
        raise ArtifactRefused(
            'A page takes no suggested changes: change the page with `write_page`, then say what you did with '
            '`reply_to_comment`.'
        )
