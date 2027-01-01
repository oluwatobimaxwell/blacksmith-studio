"""`ReviewOnce` — one review per pull request head as tickets enter Review: several tickets on one pull request enter
together (a chat's tickets sent for review at once), and the first takes the review for all of them."""

from __future__ import annotations

from django.core.cache import cache

from apps.github.models import PullRequest


class ReviewOnce:
    #: How long a head stays taken: longer than tickets moving together take, shorter than a person waits to ask again.
    SECONDS = 10 * 60

    @classmethod
    def claim(cls, pr: PullRequest, *, holder: str) -> bool:
        """Whether `holder` (a ticket) has the review of the pull request at its head, within `SECONDS`: the first to
        ask takes it, and asks again as it gets it, as a run waiting out a busy chat does."""
        key = f'flow:review:{pr.project_id}:{pr.pr_number}:{pr.head_sha}'
        return cache.add(key, holder, cls.SECONDS) or cache.get(key) == holder
