"""`CommentPayload` — a comment as the agent reads it."""

from __future__ import annotations

from typing import Any

from apps.comments.models import Comment
from utils.display_name import display_name

__all__ = ['CommentPayload']


class CommentPayload:
    @staticmethod
    def of(comment: Comment) -> dict[str, Any]:
        return {
            'id': str(comment.id),
            'author_name': CommentPayload.author(comment),
            'author_agent_slug': comment.author_agent_slug or None,
            'is_agent': bool(comment.author_agent_slug),
            'body': comment.body,
            'created_at': comment.created_at.isoformat() if comment.created_at else None,
            'edited_at': comment.edited_at.isoformat() if comment.edited_at else None,
        }

    @staticmethod
    def author(comment: Comment) -> str:
        if comment.author_user is not None:
            return display_name(comment.author_user) or 'Unknown'
        return comment.author_agent_slug or 'Unknown'
