"""`MergeAsk` — what the Merge button says to the teammate, in the chat: merge it, as a developer would."""

from __future__ import annotations

from typing import Any

__all__ = ['MergeAsk']


class MergeAsk:
    @staticmethod
    def note(pr: Any, ticket_code: str = '') -> str:
        """The ask for one pull request: the chat's own, or one of its tickets' (by `ticket_code`)."""
        whose = f"{ticket_code}'s pull request" if ticket_code else 'the pull request'
        return f'Merge {whose} #{pr.pr_number} ({pr.head_branch or "its branch"} into {pr.base_ref or "its base"}).'
