"""`HasCapability` — DRF permission bridge for the capability layer.

Subclass with a `capability_slug` and override `get_scope(...)` to
lift the target object (organization, project, whatever) off the
view. The base class runs the capability, sets `self.message` to the
denial reason on failure so DRF surfaces it in the 403 body, and
returns the state. A capability with its own refusal raises that
instead: a plan without the feature is a 402, not a 403.

Not yet wired to any endpoint — this exists so once we're ready to
enforce we can just plug capability-specific subclasses in.
"""

from __future__ import annotations

from typing import Any

from rest_framework.permissions import BasePermission

from utils.capabilities.orchestrator import Capabilities


class HasCapability(BasePermission):
    """Reusable DRF permission — checks a single capability against a
    view-supplied scope.

    Subclasses set `capability_slug` and optionally override
    `get_scope(...)`. The default scope is empty; capabilities that
    need an object rely on `has_object_permission` (which forwards the
    resolved `obj`)."""

    capability_slug: str = ''

    # ── DRF hooks ───────────────────────────────────────────────────

    def has_permission(self, request: Any, view: Any) -> bool:
        # No target object yet — run with just the scope from the view
        # (subclasses that need an object should also override
        # `has_object_permission`, which is called after DRF has
        # resolved it via `get_object`).
        return self._check(request, view, obj=None)

    def has_object_permission(self, request: Any, view: Any, obj: Any) -> bool:
        return self._check(request, view, obj=obj)

    # ── subclass extension points ───────────────────────────────────

    def get_scope(
        self, request: Any, view: Any, obj: Any | None,
    ) -> dict[str, Any]:
        """Return the kwargs to pass to the capability's `evaluate`.
        Default is empty; subclasses lift objects off the view or
        request as needed."""
        return {}

    # ── internals ───────────────────────────────────────────────────

    def _check(self, request: Any, view: Any, obj: Any | None) -> bool:
        if not self.capability_slug:
            raise NotImplementedError(
                f'{type(self).__name__} must set `capability_slug`.'
            )
        result = Capabilities(request).check(
            self.capability_slug, **self.get_scope(request, view, obj),
        )
        if not result.state:
            if result.error is not None:
                raise result.error
            # DRF renders this as the 403 response body when both
            # `has_permission` and `has_object_permission` fail.
            self.message = result.reason
        return result.state
