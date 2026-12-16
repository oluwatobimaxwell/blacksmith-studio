"""`Capability` — abstract base for a single yes/no policy check.

Concrete subclasses answer one question ("can this user manage this
org's members?") and return a `CapabilityResult` explaining the
decision. Each subclass carries a `slug` — a stable string id the
orchestrator uses to look it up and the FE reads from the payload —
so slugs must never be renamed casually.

Subclasses are stateless; state (user, cached rows, etc.) belongs on
the orchestrator that runs them.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any, ClassVar

from utils.capabilities.result import CapabilityResult


class Capability(ABC):
    """Base for a single policy check.

    Concrete subclass contract:

      - Set `slug` — the stable public id.
      - Optionally set `description` — one-line human summary for
        introspection / docs.
      - Implement `evaluate(user, **scope) -> CapabilityResult`.

    The `**scope` kwargs carry runtime context (organization,
    project, target member, etc.); each concrete capability declares
    which keys it needs and returns `deny(...)` if they're missing.
    A shared `_cache` kwarg (dict) may be passed by the orchestrator
    for cross-capability memoisation — see `Capabilities`.
    """

    slug: ClassVar[str]
    description: ClassVar[str] = ''

    @abstractmethod
    def evaluate(self, user: Any, **scope: Any) -> CapabilityResult:
        raise NotImplementedError

    def __init_subclass__(cls, **kwargs: Any) -> None:
        super().__init_subclass__(**kwargs)
        # Only concrete leaf classes need a slug — intermediate abstract
        # bases can skip. The registry rejects sluggless classes, so a
        # missing slug is caught at load time on real capabilities.
        slug = getattr(cls, 'slug', None)
        if slug is None or not isinstance(slug, str):
            return
        if not slug:
            raise TypeError(
                f'{cls.__name__} defines an empty slug; slugs must be '
                'non-empty stable identifiers.'
            )
