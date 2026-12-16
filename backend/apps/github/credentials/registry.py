"""`CredentialRegistry` — the central resolver.

The registry owns two things:

  1. The per-purpose provider chain. Each `CredentialPurpose` maps to
     an ordered tuple of provider classes. First one to preflight
     successfully wins.
  2. The resolution walk. Iterate the chain, mint, preflight,
     invoke the failing provider's `on_preflight_failure` hook, and
     move on. If everything fails, raise `NoCredentialAvailable`
     carrying the full `ResolutionAttempt` trail.

Chains are a class attribute so tests + production see the same order
and misuse is one grep away. Overriding chains — e.g. for a per-org
policy — subclasses the registry and replaces `_CHAINS`.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, ClassVar

from apps.github.credentials.base import RepoCredentialProvider
from apps.github.credentials.errors import CredentialUnavailable, NoCredentialAvailable
from apps.github.credentials.providers import AppInstallProvider, UserOAuthProvider
from apps.github.credentials.types import (
    CredentialPurpose,
    CredentialSource,
    HealthStatus,
    RepoCredential,
    ResolutionAttempt,
)

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser


__all__ = ['CredentialRegistry']

logger = logging.getLogger(__name__)


class CredentialRegistry:
    """Resolve `(project, actor, purpose) → RepoCredential`.

    Callers never touch providers directly. They ask the registry
    what to use for a given purpose; the registry handles the
    fallback, the preflight, the self-heal calls, and the audit
    trail.

    Stateless — instantiate freely. Subclasses can override
    `_CHAINS` for per-org / per-project policy without touching call
    sites."""

    #: Per-purpose ordered provider chain. First provider to preflight
    #: successfully wins. Order matters: the primary is the *natural*
    #: fit for the purpose; the rest are durability fallbacks.
    _CHAINS: ClassVar[dict[
        CredentialPurpose, tuple[type[RepoCredentialProvider], ...],
    ]] = {
        # User in flight: their OAuth first (their permissions ===
        # their app permissions). App install as fallback so an
        # OAuth hiccup doesn't block them.
        CredentialPurpose.USER_ACTION: (
            UserOAuthProvider,
            AppInstallProvider,
        ),
        # Lars review posts: App install only. OAuth attribution
        # defeats the point of an independent bot reviewer.
        CredentialPurpose.BOT_IDENTITY: (
            AppInstallProvider,
        ),
        # Automated jobs (nightly clone, webhook handlers): App
        # install only. There's no user to fall back to.
        CredentialPurpose.BACKGROUND: (
            AppInstallProvider,
        ),
    }

    def resolve(
        self,
        *,
        project: 'Project',
        actor: 'CustomUser | None' = None,
        purpose: CredentialPurpose,
    ) -> RepoCredential:
        chain = self._CHAINS.get(purpose)
        if chain is None:
            raise NoCredentialAvailable(
                project=project, purpose=purpose, attempts=[],
            )

        attempts: list[ResolutionAttempt] = []
        for provider_cls in chain:
            provider = provider_cls()
            if not provider.can_serve(project=project, actor=actor):
                attempts.append(
                    ResolutionAttempt.no_material(
                        provider_cls, source=provider.source,
                    ),
                )
                continue
            try:
                credential = provider.mint(project=project, actor=actor)
            except CredentialUnavailable as exc:
                attempts.append(
                    ResolutionAttempt.mint_failed(
                        provider_cls, source=provider.source,
                        detail=str(exc),
                    ),
                )
                continue

            result = provider.preflight(
                project=project, credential=credential,
            )
            if result.ok:
                attempts.append(
                    ResolutionAttempt.success(
                        provider_cls, source=provider.source,
                    ),
                )
                logger.info(
                    'credential resolved: purpose=%s project=%s '
                    'source=%s identity=%s',
                    purpose.value, project.pk,
                    credential.source.value, credential.identity,
                )
                return credential

            detail = (
                result.error.message
                if result.error else 'Preflight failed.'
            )
            attempts.append(
                ResolutionAttempt.preflight_failed(
                    provider_cls, source=provider.source, detail=detail,
                    status_code=(
                        result.error.status_code if result.error else None
                    ),
                ),
            )
            self._invoke_self_heal(
                provider=provider, project=project, actor=actor,
                credential=credential, result=result,
            )

        raise NoCredentialAvailable(
            project=project, purpose=purpose, attempts=attempts,
        )

    def health(
        self,
        *,
        project: 'Project',
        actor: 'CustomUser | None' = None,
    ) -> dict[CredentialSource, HealthStatus]:
        """Read-only per-provider health report. Every provider in
        any chain gets a slot in the output — the health endpoint
        renders them in a stable order so the FE can key off source
        without worrying about presence."""
        report: dict[CredentialSource, HealthStatus] = {}
        seen: set[type[RepoCredentialProvider]] = set()
        for chain in self._CHAINS.values():
            for provider_cls in chain:
                if provider_cls in seen:
                    continue
                seen.add(provider_cls)
                provider = provider_cls()
                report[provider.source] = provider.check_health(
                    project=project, actor=actor,
                )
        return report

    # ── internals ─────────────────────────────────────────────────

    @staticmethod
    def _invoke_self_heal(
        *,
        provider: RepoCredentialProvider,
        project: 'Project',
        actor: 'CustomUser | None',
        credential: RepoCredential,
        result,
    ) -> None:
        """Failure in the self-heal path must never propagate — the
        next provider in the chain deserves a fair try. Log + swallow."""
        try:
            provider.on_preflight_failure(
                project=project, actor=actor,
                credential=credential, result=result,
            )
        except Exception:  # noqa: BLE001 — self-heal is best-effort
            logger.exception(
                'credential self-heal raised for source=%s project=%s',
                provider.source.value, project.pk,
            )
