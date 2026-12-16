"""Domain errors raised by `GithubClient`.

We deliberately do *not* re-raise githubkit's own exception types from
the wrapper — callers should be able to handle GitHub failures without
ever importing githubkit. The `message` attribute carries GitHub's own
`message` field when present (which is usually the most actionable
thing to show a user).
"""

from __future__ import annotations

__all__ = [
    'GithubClientError',
    'GithubAuthError',
    'GithubForbiddenError',
    'GithubNotFoundError',
    'GithubValidationError',
    'GithubBranchExistsError',
    'GithubRepoNameTakenError',
    'GithubEmptyRepoError',
]


class GithubClientError(Exception):
    """Base class for every failure surfaced by `GithubClient`."""

    def __init__(self, message: str, status_code: int = 0) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code

    def __str__(self) -> str:  # pragma: no cover — trivial
        return self.message


class GithubAuthError(GithubClientError):
    """401 — token missing, expired, or invalid."""


class GithubForbiddenError(GithubClientError):
    """403 — rate-limited, missing scope, or repo is private and the
    token doesn't have access.
    """


class GithubNotFoundError(GithubClientError):
    """404 — repo/file/secret/installation doesn't exist (or is hidden
    from this token).
    """


class GithubValidationError(GithubClientError):
    """422 — GitHub rejected the request body (e.g. fork name conflict,
    empty repo can't be forked).
    """


class GithubBranchExistsError(GithubValidationError):
    """422 + `Reference already exists` — distinct so callers can
    soft-success rather than hard-fail."""


class GithubRepoNameTakenError(GithubValidationError):
    """422 + `name already exists on this account` — distinct because
    it is the one create failure the person reading it can fix, and
    the fix is a different name rather than a different permission."""


class GithubEmptyRepoError(GithubClientError):
    """Repo exists but has no commits on its default branch yet —
    nothing to branch from. Surfaces an actionable message ("add a
    first commit") rather than a generic 5xx."""
