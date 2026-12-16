"""Exception hierarchy for the credential layer.

Two concerns:

  * `CredentialUnavailable` — raised by a single provider's `mint`
    when it can't produce a credential (missing raw material,
    upstream 5xx from GitHub's App-token endpoint, etc.). Doesn't
    end resolution — the registry catches it and tries the next
    provider in the chain.
  * `NoCredentialAvailable` — raised by the registry when every
    provider in the chain has failed. Carries the full
    `ResolutionAttempt` trail so callers can surface a specific,
    actionable message.

Kept separate from `types.py` because `NoCredentialAvailable` needs
`ResolutionAttempt`, but the value objects shouldn't need to know
about exceptions.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.github.credentials.advice import CredentialAdvice

if TYPE_CHECKING:
    from apps.projects.models import Project

    from apps.github.credentials.types import CredentialPurpose, ResolutionAttempt


__all__ = [
    'CredentialUnavailable',
    'NoCredentialAvailable',
]


class CredentialUnavailable(Exception):
    """A provider tried to mint and couldn't. Kept lightweight —
    just a message; the registry wraps it into a
    `ResolutionAttempt.mint_failed` so the full trail carries the
    provider name too."""


class NoCredentialAvailable(Exception):
    """The whole chain gave up. Carries every provider's attempt so
    callers can render a specific error: "Reconnect GitHub (your
    token expired) — or ask the project owner to reinstall the
    Blacksmith App on `owner`.". The chain of attempts is intended
    to be logged verbatim on failure.

    Two readings, and the difference matters. `str(exc)` is the trail
    — provider classes, a project id, outcome slugs — and belongs in
    a log. `user_message` is the sentence, and it is the only one of
    the two that may be shown to somebody."""

    def __init__(
        self,
        *,
        project: 'Project',
        purpose: 'CredentialPurpose',
        attempts: 'list[ResolutionAttempt]',
    ) -> None:
        self.project = project
        self.purpose = purpose
        self.attempts = tuple(attempts)
        super().__init__(self._render_message())

    @property
    def user_message(self) -> str:
        """What went wrong, for the person waiting on the build.

        A failed sandbox build writes its reason onto a row that the
        setup step, the project banner and the settings panel all
        read, so whatever lands here is read by whoever owns the
        project — not by us."""
        return CredentialAdvice(
            attempts=self.attempts,
            repo=getattr(self.project, 'repo_full_name', '') or '',
        ).sentence()

    def _render_message(self) -> str:
        parts = [
            f"No GitHub credential could serve '{self.purpose.value}' "
            f'on project {self.project.pk}. Attempts:',
        ]
        for attempt in self.attempts:
            parts.append(
                f'  - {attempt.provider} '
                f'({attempt.source.value}) → {attempt.outcome}: '
                f'{attempt.detail}',
            )
        return '\n'.join(parts)
