"""`ReviewOnce` — one review per pull request head as tickets enter Review: several tickets on one pull request enter
together (a chat's tickets sent for review at once), and the first takes the review for all of them."""

from __future__ import annotations

from django.core.cache import cache

from apps.github.models import PullRequest


class ReviewOnce:
    #: How long a head stays taken: longer than tickets moving together take, shorter than a person waits to ask again.
    SECONDS = 10 * 60

    @classmethod
    def claim(cls, pr: PullRequest) -> bool:
        """Whether this is the first ask to review the pull request at its head, within `SECONDS`."""
        return cache.add(f'flow:review:{pr.project_id}:{pr.pr_number}:{pr.head_sha}', 1, cls.SECONDS)
