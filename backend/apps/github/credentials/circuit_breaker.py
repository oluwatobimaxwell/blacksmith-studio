"""`CircuitBreakerProvider` — decorator that short-circuits a
provider after repeated failures.

Wraps another provider. Tracks preflight results in Redis keyed on
`(project, source)`. After N failures within a window, `can_serve`
returns False for T minutes so the registry falls straight through
to the next provider without wasting a mint round-trip. A success
resets the counter.

State lives in Redis so the breaker is honoured across every worker
in the fleet, not just the one that saw the failure. Falls back to
never-tripping when Redis is unreachable — the wrapped provider is
still tried, just without the durability boost.
"""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import TYPE_CHECKING, ClassVar

from django.conf import settings

from apps.github.credentials.base import RepoCredentialProvider
from apps.github.credentials.types import (
    CredentialSource,
    HealthStatus,
    PreflightResult,
    RepoCredential,
)

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser


__all__ = ['CircuitBreakerProvider']

logger = logging.getLogger(__name__)

_DEFAULT_FAILURE_THRESHOLD = 3
_DEFAULT_COOLDOWN = timedelta(minutes=5)


class CircuitBreakerProvider(RepoCredentialProvider):
    """Wraps another provider. Same interface — swapping into a
    chain is transparent to the registry. Never breaks the wrapped
    provider's contract; on Redis failure it degrades to a
    pass-through."""

    #: Matches the wrapped provider's source so registry / health
    #: bookkeeping still round-trips by source.
    source: ClassVar[CredentialSource]  # set in __init__

    def __init__(
        self,
        inner: RepoCredentialProvider,
        *,
        failure_threshold: int = _DEFAULT_FAILURE_THRESHOLD,
        cooldown: timedelta = _DEFAULT_COOLDOWN,
        redis_client=None,
    ) -> None:
        self._inner = inner
        self._threshold = failure_threshold
        self._cooldown = cooldown
        self._redis_client = redis_client
        # `source` is a class-var on the base; copy the wrapped
        # provider's value so registry code that reads
        # `type(provider).source` (rare) still gets the right value.
        # We also set it on the instance so `.source` works directly.
        object.__setattr__(self, 'source', inner.source)

    # ── passthroughs with a short-circuit ────────────────────────

    def can_serve(
        self, *, project: 'Project', actor: 'CustomUser | None',
    ) -> bool:
        if self._is_open(project):
            logger.info(
                'circuit_breaker: open for source=%s project=%s — '
                'skipping without mint attempt',
                self.source.value, project.pk,
            )
            return False
        return self._inner.can_serve(project=project, actor=actor)

    def mint(
        self, *, project: 'Project', actor: 'CustomUser | None',
    ) -> RepoCredential:
        return self._inner.mint(project=project, actor=actor)

    def preflight(
        self, *, project: 'Project', credential: RepoCredential,
    ) -> PreflightResult:
        result = self._inner.preflight(
            project=project, credential=credential,
        )
        if result.ok:
            self._record_success(project)
        else:
            self._record_failure(project)
        return result

    def on_preflight_failure(
        self,
        *,
        project: 'Project',
        actor: 'CustomUser | None',
        credential: RepoCredential,
        result: PreflightResult,
    ) -> None:
        self._inner.on_preflight_failure(
            project=project, actor=actor,
            credential=credential, result=result,
        )

    def check_health(
        self, *, project: 'Project', actor: 'CustomUser | None',
    ) -> HealthStatus:
        return self._inner.check_health(project=project, actor=actor)

    # ── breaker state ────────────────────────────────────────────

    def _key(self, project: 'Project') -> str:
        return f'gh_cred_breaker:{self.source.value}:{project.pk}'

    def _redis(self):
        if self._redis_client is not None:
            return self._redis_client
        # Lazy so imports don't require a live Redis at test time.
        try:
            import redis  # type: ignore[import-untyped]
        except ImportError:  # pragma: no cover — redis is a hard dep
            return None
        url = getattr(settings, 'REDIS_URL', '') or ''
        if not url:
            return None
        try:
            return redis.Redis.from_url(url)
        except Exception:  # noqa: BLE001 — degrade to pass-through
            return None

    def _is_open(self, project: 'Project') -> bool:
        client = self._redis()
        if client is None:
            return False
        try:
            raw = client.get(self._key(project))
        except Exception:  # noqa: BLE001 — degrade to pass-through
            return False
        if raw is None:
            return False
        try:
            failures = int(raw)
        except (TypeError, ValueError):
            return False
        return failures >= self._threshold

    def _record_failure(self, project: 'Project') -> None:
        client = self._redis()
        if client is None:
            return
        try:
            pipe = client.pipeline()
            pipe.incr(self._key(project))
            pipe.expire(self._key(project), int(self._cooldown.total_seconds()))
            pipe.execute()
        except Exception:  # noqa: BLE001
            logger.exception(
                'circuit_breaker: failed to record failure for '
                'source=%s project=%s',
                self.source.value, project.pk,
            )

    def _record_success(self, project: 'Project') -> None:
        client = self._redis()
        if client is None:
            return
        try:
            client.delete(self._key(project))
        except Exception:  # noqa: BLE001
            logger.exception(
                'circuit_breaker: failed to reset counter for '
                'source=%s project=%s',
                self.source.value, project.pk,
            )
