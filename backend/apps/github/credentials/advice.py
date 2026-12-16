"""`CredentialAdvice` — the resolution trail, as one sentence.

`NoCredentialAvailable` carries every provider that was tried: class
names, a project id, outcome slugs like `preflight_failed`. That is
the right thing to put in a log and the wrong thing to put on a
screen, and it was reaching the screen in full — the whole body of a
"that build didn't finish" banner was a provider chain.

So the trail has two readings now. `str(exc)` stays as it was, for
the log. This is the other one: what is wrong, and who can undo it.
The status code GitHub answered with is the only part of the trail
that says anything an outsider can act on, so it is the only part
read here.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Iterable

if TYPE_CHECKING:
    from apps.github.credentials.types import ResolutionAttempt


__all__ = ['CredentialAdvice']


class CredentialAdvice:
    #: Their own grant is dead. The only one on this list somebody
    #: can fix without asking anyone, so it is read first.
    EXPIRED = (
        'Your GitHub connection has expired. Reconnect GitHub and '
        'try again.'
    )
    #: GitHub answers 404 both for a repository that is gone and for
    #: one the credential cannot see, and will not say which — so the
    #: sentence names both.
    UNREACHABLE = (
        'We could not reach {repo} on GitHub. Check that it still '
        'exists and that the Blacksmith app is installed on it.'
    )
    FORBIDDEN = (
        'GitHub would not let us read {repo}. The Blacksmith app may '
        'need to be given access to it again.'
    )
    NOT_CONNECTED = (
        'GitHub is not connected for this repository yet. Connect '
        'your GitHub account, or ask the project owner to install '
        'the Blacksmith app on it.'
    )
    NO_REPO = 'This project has no GitHub repository connected yet.'

    def __init__(
        self, *, attempts: 'Iterable[ResolutionAttempt]', repo: str = '',
    ) -> None:
        self._attempts = tuple(attempts)
        self._repo = repo

    def sentence(self) -> str:
        """One line, naming the repository where naming it helps."""
        if not self._repo:
            return self.NO_REPO
        codes = {
            attempt.status_code for attempt in self._attempts
            if attempt.status_code
        }
        if 401 in codes:
            return self.EXPIRED
        if 404 in codes:
            return self.UNREACHABLE.format(repo=self._repo)
        if 403 in codes:
            return self.FORBIDDEN.format(repo=self._repo)
        return self.NOT_CONNECTED
