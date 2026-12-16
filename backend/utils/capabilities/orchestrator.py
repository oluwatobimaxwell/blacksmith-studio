"""`Capabilities` — the request-scoped facade for capability checks.

Constructed with a DRF-style `request`, it exposes the registered
capabilities by slug and shares a per-instance cache so multiple
capabilities looking at the same `(user, organization)` pair don't
re-query the database.

Typical use inside a permission class or serializer::

    caps = Capabilities(request)
    if not caps.check('can_manage_members', organization=org):
        raise PermissionDenied(caps.last_reason)

Or bulk (e.g. emitting the FE payload)::

    payload = {
        slug: result.to_dict()
        for slug, result in caps.all(organization=org).items()
    }
"""

from __future__ import annotations

from types import SimpleNamespace
from typing import Any

from utils.capabilities.base import Capability
from utils.capabilities.result import CapabilityResult


class Capabilities:
    """Registry + request-scoped runner for capability checks.

    The registry is populated at import time by
    `Capabilities.register(<CapabilityClass>)`. Each concrete
    capability's module registers itself; the app-ready hook (or a
    plain import barrel) triggers the imports so every capability is
    reachable by slug.
    """

    _REGISTRY: dict[str, type[Capability]] = {}

    def __init__(self, request: Any) -> None:
        self.request = request
        self.user = getattr(request, 'user', None)
        # Per-instance cache shared across capabilities. Keys are
        # capability-defined tuples (see helpers under `org/`).
        self._cache: dict[tuple, Any] = {}

    @classmethod
    def for_user(cls, user: Any) -> 'Capabilities':
        """Run capabilities for a user with no request in hand —
        service-layer callers, management commands, agent tools.

        Exists so those callers don't each invent a stand-in request;
        that the orchestrator only reads `.user` off it is an internal
        detail, not a contract three files should be encoding.
        """
        return cls(SimpleNamespace(user=user))

    # ── registration ────────────────────────────────────────────────

    @classmethod
    def register(cls, capability_cls: type[Capability]) -> type[Capability]:
        """Register a capability class by its slug. Idempotent so
        re-imports (e.g. under Django's autoreload) don't blow up."""
        slug = capability_cls.slug
        existing = cls._REGISTRY.get(slug)
        if existing is not None and existing is not capability_cls:
            raise ValueError(
                f'Capability slug {slug!r} is already registered to '
                f'{existing.__name__}; refusing to shadow with '
                f'{capability_cls.__name__}.'
            )
        cls._REGISTRY[slug] = capability_cls
        return capability_cls

    @classmethod
    def registered(cls) -> dict[str, type[Capability]]:
        """Snapshot of the registry — copy so callers can't mutate the
        source of truth."""
        return dict(cls._REGISTRY)

    @classmethod
    def unregister(cls, slug: str) -> None:
        """Remove a capability from the registry. Intended for test
        teardown of ad-hoc fixture capabilities — production code
        never needs this."""
        cls._REGISTRY.pop(slug, None)

    # ── checks ──────────────────────────────────────────────────────

    def check(self, slug: str, **scope: Any) -> CapabilityResult:
        """Run a single capability by slug. Anonymous / missing users
        short-circuit to deny."""
        if self.user is None or not getattr(self.user, 'is_authenticated', False):
            return CapabilityResult.deny('You must be signed in.')
        capability_cls = self._resolve(slug)
        return capability_cls().evaluate(
            self.user, _cache=self._cache, **scope,
        )

    def allows(self, slug: str, **scope: Any) -> bool:
        """Boolean sugar — for `if caps.allows('...'):` call sites."""
        return self.check(slug, **scope).state

    def require(self, slug: str, **scope: Any) -> None:
        """Run a capability and raise its own reason when it denies.

        The serializer-shaped sugar: a denial becomes a
        `ValidationError` carrying the sentence the capability wrote,
        so the reader is told why rather than being handed a bare 400.
        Every `validate_*` that gates on a capability was spelling this
        out itself, which is how one of them ended up with a raw ORM
        filter instead.
        """
        from rest_framework import serializers

        result = self.check(slug, **scope)
        if not result.state:
            raise result.error or serializers.ValidationError(result.reason)

    def all(self, **scope: Any) -> dict[str, CapabilityResult]:
        """Evaluate every registered capability against a single
        scope. Used by serializers that emit the full capability
        payload to the FE."""
        if self.user is None or not getattr(self.user, 'is_authenticated', False):
            return {
                slug: CapabilityResult.deny('You must be signed in.')
                for slug in self._REGISTRY
            }
        return {
            slug: capability_cls().evaluate(
                self.user, _cache=self._cache, **scope,
            )
            for slug, capability_cls in self._REGISTRY.items()
        }

    def subset(self, slugs: list[str], **scope: Any) -> dict[str, CapabilityResult]:
        """Run a named subset of capabilities. Same shape as `.all()`
        but only the requested slugs — useful when the FE only needs
        a few for a given surface."""
        return {slug: self.check(slug, **scope) for slug in slugs}

    # ── internals ───────────────────────────────────────────────────

    def _resolve(self, slug: str) -> type[Capability]:
        capability_cls = self._REGISTRY.get(slug)
        if capability_cls is None:
            raise KeyError(f'Unknown capability: {slug!r}')
        return capability_cls
