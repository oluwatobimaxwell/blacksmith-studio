"""`DocCommentRules` — a doc's thread points at text in one block; its suggestion replaces text in that block."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.projects.artifacts.comment_rules import CommentRules
from apps.projects.artifacts.exceptions import ArtifactRefused

if TYPE_CHECKING:
    from apps.projects.models import ArtifactThread

__all__ = ['DocCommentRules']


class DocCommentRules(CommentRules):
    def anchor(self, anchor: dict[str, Any], quote: str) -> dict[str, Any]:
        block_id = anchor.get('block_id')
        if not isinstance(block_id, str) or not block_id or not quote.strip():
            raise ArtifactRefused('A comment on a doc points at text in one of its blocks.')
        return {'block_id': block_id}

    def change(self, thread: 'ArtifactThread', change: dict[str, Any]) -> dict[str, Any]:
        find, replace = change.get('find'), change.get('replace')
        if not isinstance(find, str) or not find or not isinstance(replace, str):
            raise ArtifactRefused('Say the text to replace and what replaces it.')
        if find not in thread.quote:
            raise ArtifactRefused('Suggest a change to the text the comment is about.')
        return {'block_id': thread.anchor['block_id'], 'find': find, 'replace': replace}
