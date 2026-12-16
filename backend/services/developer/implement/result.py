"""What an implementation run came to."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['ImplementPass']


@dataclass(frozen=True, slots=True)
class ImplementPass:
    """The endings a run can have, told apart.

    `ok` alone is not enough for the caller: a run that wrote nothing
    is not a run that failed, and a run that wrote and could not push
    is not a run that wrote nothing. Each carries a sentence somebody
    can act on rather than a code they have to look up.
    """

    #: Reasons, so callers match on a value rather than on prose.
    BUSY = 'busy'
    NO_REPO = 'no_repo'
    NO_CHANGE = 'no_change'
    NO_CREDIT = 'no_credit'
    FAILED = 'failed'
    #: The sandbox stopped answering mid-session.
    UNRESPONSIVE = 'unresponsive'

    ok: bool = False
    reason: str = ''
    #: What to say to whoever is waiting. Empty on success.
    message: str = ''
    branch: str = ''
    commit_sha: str = ''
    pr_number: int | None = None
    pr_url: str = ''

    @classmethod
    def wrote(
        cls, *, branch: str, commit_sha: str, pr_number: int | None,
        pr_url: str,
    ) -> 'ImplementPass':
        return cls(
            ok=True, branch=branch, commit_sha=commit_sha,
            pr_number=pr_number, pr_url=pr_url,
        )

    @classmethod
    def refused(cls, reason: str, message: str) -> 'ImplementPass':
        return cls(ok=False, reason=reason, message=message)
