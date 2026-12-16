"""`PriorReviewFetcher` — our own inline comments, and the replies
underneath them, read off GitHub.

GitHub rather than the webhook-mirrored `ReviewComment` table: a
review fired shortly after a push can outrun the webhook, and GitHub's
own view is authoritative regardless.

`None` when there is nothing prior, so the first pass on a pull
request stays lean and the prompt skips the block entirely.
"""

from __future__ import annotations

import logging

from services.developer.review.prior.prior import PriorFinding, PriorReplyLine, PriorReview

__all__ = ['PriorReviewFetcher']

logger = logging.getLogger(__name__)


class PriorReviewFetcher:
    def __init__(self, github, *, bot_login: str) -> None:
        self._github = github
        self._bot_login = bot_login

    def fetch(self, pr_number: int) -> PriorReview | None:
        comments = self._comments(pr_number)
        if not comments:
            return None

        ours = [
            c for c in comments
            if c.get('user_login') == self._bot_login
            and not c.get('in_reply_to_id')
        ]
        if not ours:
            return None

        replies = self._replies_by_root(comments)
        return PriorReview(findings=tuple(
            self._finding(comment, replies.get(comment['id'], []))
            for comment in ours
        ))

    # ── internals ──────────────────────────────────────────────────

    def _comments(self, pr_number: int) -> list[dict]:
        try:
            return self._github.review_comments(pr_number)
        except Exception:
            # Prior context is a bonus, not a precondition. A failed
            # fetch costs the pass its memory of last round; it must
            # not cost the apprentice the review.
            logger.warning(
                'review: could not read prior comments on PR #%s',
                pr_number, exc_info=True,
            )
            return []

    # ── pure ───────────────────────────────────────────────────────

    @classmethod
    def _replies_by_root(cls, comments: list[dict]) -> dict[int, list[dict]]:
        """Every reply grouped under the finding it hangs from.

        Walked to the root rather than read off `in_reply_to_id`
        directly: GitHub sometimes anchors a reply to a sibling reply,
        and taking the parent at face value would strand half a
        conversation."""
        by_id = {c['id']: c for c in comments if c.get('id')}
        grouped: dict[int, list[dict]] = {}
        for comment in comments:
            parent = comment.get('in_reply_to_id')
            if parent is None:
                continue
            root = cls._root_id(parent, by_id)
            if root is not None:
                grouped.setdefault(root, []).append(comment)
        return grouped

    @staticmethod
    def _root_id(parent_id: int, by_id: dict[int, dict]) -> int | None:
        seen: set[int] = set()
        current: int | None = parent_id
        while current is not None and current not in seen:
            seen.add(current)
            node = by_id.get(current)
            if node is None:
                return current
            parent = node.get('in_reply_to_id')
            if not parent:
                return current
            current = parent
        return None

    @staticmethod
    def _finding(comment: dict, replies: list[dict]) -> PriorFinding:
        ordered = sorted(replies, key=lambda r: r.get('created_at', ''))
        return PriorFinding(
            path=comment.get('path', ''),
            line=comment.get('line'),
            body=comment.get('body', ''),
            commit_sha=comment.get('commit_id', ''),
            replies=tuple(
                PriorReplyLine(
                    author=reply.get('user_login', '') or 'author',
                    body=reply.get('body', ''),
                )
                for reply in ordered if reply.get('body')
            ),
        )
