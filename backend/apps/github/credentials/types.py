"""Value objects for the credential layer.

These are frozen dataclasses + enums. They carry information *about*
credentials — the actual mint / verify / self-heal logic lives on
providers. Kept separate so tests can construct realistic scenarios
without touching GitHub, and so the exception classes below can carry
the full resolution trail without depending on `RepoCredentialProvider`.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Literal

from django.db import models

__all__ = [
    'CredentialSource',
    'CredentialPurpose',
    'RepoCredential',
    'PreflightError',
    'PreflightResult',
    'HealthState',
    'HealthStatus',
    'ResolutionAttempt',
]


class CredentialSource(models.TextChoices):
    """Which credential mechanism minted a token. Kept as a TextChoices
    so it can flow into audit rows and logs verbatim."""

    OAUTH = 'oauth', 'User OAuth'
    APP_INSTALL = 'app_install', 'App installation'


class CredentialPurpose(models.TextChoices):
    """What the caller wants credentials for. Drives the fallback
    chain in `CredentialRegistry`. Adding a purpose is one enum entry
    + one chain entry in the registry."""

    #: Something the current user is doing (clone, branch, PR create).
    #: Prefer their OAuth so their permissions === their app
    #: permissions; fall back to App install so a temporary OAuth
    #: hiccup doesn't block them.
    USER_ACTION = 'user_action', "User's own repo action"

    #: Something that must appear as the bot on GitHub (Lars review
    #: posts, inline comment replies). App install only — OAuth
    #: attribution defeats the purpose.
    BOT_IDENTITY = 'bot_identity', 'Bot-attributed action'

    #: Automated job with no user in flight (nightly clone, webhook
    #: handler). App install only.
    BACKGROUND = 'background', 'Automated job'


@dataclass(frozen=True, slots=True)
class RepoCredential:
    """One authenticated way to talk to GitHub for a specific project.

    Carries source + identity so logs / audits / debugging know which
    credential did what without extra plumbing. `expires_at` is a hint,
    not a guarantee — the credential may be revoked before then. Never
    trust the value; always let the caller's GitHub call surface the
    real state."""

    #: The raw token. Redacted in `__repr__` — never log the object.
    token: str
    source: CredentialSource
    #: Human-readable identity string. `user:<pk>` for OAuth,
    #: `app_install:<id>` for App. Ends up in log lines.
    identity: str
    #: When GitHub says this token stops being valid. `None` for
    #: non-expiring classic OAuth tokens.
    expires_at: datetime | None = None

    def authenticated_url(self, repo_full_name: str) -> str:
        """`https://x-access-token:<token>@github.com/<repo>.git` —
        the shape `git clone` accepts."""
        return (
            f'https://x-access-token:{self.token}@github.com/'
            f'{repo_full_name}.git'
        )

    def __repr__(self) -> str:
        # Never leak the token in a repr — dataclass default would.
        return (
            f'RepoCredential(source={self.source.value!r}, '
            f'identity={self.identity!r}, token=<redacted>, '
            f'expires_at={self.expires_at!r})'
        )


@dataclass(frozen=True, slots=True)
class PreflightError:
    """The specific failure a preflight raised. `status_code` lines
    up with GitHub's HTTP semantics (401 = token dead, 403 = scope /
    rate-limit, 404 = token can't see the repo)."""

    status_code: int
    message: str


@dataclass(frozen=True, slots=True)
class PreflightResult:
    """Outcome of verifying a credential against the project's repo.
    `ok=True` when GitHub answered 200; `error` carries the specifics
    otherwise."""

    ok: bool
    error: PreflightError | None = None

    @classmethod
    def success(cls) -> 'PreflightResult':
        return cls(ok=True)

    @classmethod
    def failed(
        cls, *, status_code: int, message: str,
    ) -> 'PreflightResult':
        return cls(
            ok=False,
            error=PreflightError(status_code=status_code, message=message),
        )


#: State values the health endpoint surfaces. Every non-healthy state
#: names something specific enough that the FE can render an actionable
#: banner without translation.
HealthState = Literal[
    'healthy',
    'missing',           # user hasn't connected / App not installed
    'stale',             # token/install exists but GitHub rejected it
    'no_access',         # token works but can't reach this repo
    'not_applicable',    # this provider has nothing to do here
]


@dataclass(frozen=True, slots=True)
class HealthStatus:
    """Per-provider health report for the credentials-health endpoint.
    Never triggers side effects — read-only view. When state is
    non-healthy, the tuple `(who_can_fix, action_url, action_label)`
    tells the FE what button to render for the right user."""

    state: HealthState
    message: str
    who_can_fix: Literal[
        'self', 'project_owner', 'org_admin', 'nobody',
    ] | None = None
    action_url: str | None = None
    action_label: str | None = None

    @classmethod
    def healthy(cls) -> 'HealthStatus':
        return cls(state='healthy', message='Ready.')

    @classmethod
    def not_applicable(cls, message: str) -> 'HealthStatus':
        return cls(
            state='not_applicable', message=message, who_can_fix='nobody',
        )

    @classmethod
    def missing(
        cls, message: str, *,
        who_can_fix: str = 'self',
        action_url: str | None = None,
        action_label: str | None = None,
    ) -> 'HealthStatus':
        return cls(
            state='missing', message=message,
            who_can_fix=who_can_fix,  # type: ignore[arg-type]
            action_url=action_url, action_label=action_label,
        )

    @classmethod
    def stale(
        cls, message: str, *,
        who_can_fix: str = 'self',
        action_url: str | None = None,
        action_label: str | None = None,
    ) -> 'HealthStatus':
        return cls(
            state='stale', message=message,
            who_can_fix=who_can_fix,  # type: ignore[arg-type]
            action_url=action_url, action_label=action_label,
        )

    @classmethod
    def no_access(
        cls, message: str, *,
        who_can_fix: str = 'self',
        action_url: str | None = None,
        action_label: str | None = None,
    ) -> 'HealthStatus':
        return cls(
            state='no_access', message=message,
            who_can_fix=who_can_fix,  # type: ignore[arg-type]
            action_url=action_url, action_label=action_label,
        )


ResolutionOutcome = Literal[
    'no_material',        # provider.can_serve returned False
    'mint_failed',        # provider.mint raised CredentialUnavailable
    'preflight_failed',   # provider.preflight returned ok=False
    'success',            # this provider won the resolution
]


@dataclass(frozen=True, slots=True)
class ResolutionAttempt:
    """One provider's turn in a credential-resolution walk. The
    registry collects these into a trail so a `NoCredentialAvailable`
    exception can show *exactly* what was tried and why each provider
    failed — reading one traceback tells you what's wrong."""

    provider: str
    source: CredentialSource
    outcome: ResolutionOutcome
    detail: str
    #: What GitHub answered, for a preflight that GitHub answered.
    #: `None` everywhere else. The one part of an attempt that says
    #: something a reader outside the team can act on, which is what
    #: `CredentialAdvice` turns into a sentence.
    status_code: int | None = None

    @classmethod
    def no_material(
        cls, provider_cls: type, *, source: CredentialSource, detail: str = '',
    ) -> 'ResolutionAttempt':
        return cls(
            provider=provider_cls.__name__, source=source,
            outcome='no_material',
            detail=detail or 'Provider has no source available.',
        )

    @classmethod
    def mint_failed(
        cls, provider_cls: type, *, source: CredentialSource, detail: str,
    ) -> 'ResolutionAttempt':
        return cls(
            provider=provider_cls.__name__, source=source,
            outcome='mint_failed', detail=detail,
        )

    @classmethod
    def preflight_failed(
        cls, provider_cls: type, *, source: CredentialSource, detail: str,
        status_code: int | None = None,
    ) -> 'ResolutionAttempt':
        return cls(
            provider=provider_cls.__name__, source=source,
            outcome='preflight_failed', detail=detail,
            status_code=status_code,
        )

    @classmethod
    def success(
        cls, provider_cls: type, *, source: CredentialSource,
    ) -> 'ResolutionAttempt':
        return cls(
            provider=provider_cls.__name__, source=source,
            outcome='success', detail='Preflight passed.',
        )
