"""`ConflictFix` — what the teammate is asked, in the chat, when sent to bring the branch up to date with its base."""

from __future__ import annotations

from typing import Any

__all__ = ['ConflictFix']


class ConflictFix:
    """The base branch is merged into the ticket's branch before the turn
    starts, in its sandbox; the teammate resolves whatever that left in
    conflict, and the commit that follows concludes the merge."""

    #: The message the Fix button sends. Also how the ask is known again.
    NOTE = (
        'The pull request cannot merge: the branch has fallen behind its base, or conflicts with it. '
        'The base has been merged into the branch for you. Resolve every conflict it left, keeping what '
        'both sides meant to do, and check nothing that uses the code you touched is broken.'
    )

    @classmethod
    def merge_in(cls, messages: list[str], task: Any) -> str:
        """The base to merge in before the turn, when it was asked for, or ''."""
        return cls.base_of(task) if cls.NOTE in messages else ''

    @staticmethod
    def base_of(task: Any) -> str:
        """The branch the ticket's pull request merges into, or ''."""
        from apps.github.models import PullRequest

        pr = PullRequest.latest_for(task)
        return pr.base_ref if pr is not None else ''
