"""Internal helpers shared by every org capability.

The per-request cache passed via the `_cache` kwarg is a plain dict;
we use `(user_pk, org_pk)` as the key so multiple capabilities looking
at the same (user, org) pair reuse the same `OrganizationManager`
lookup.
"""

from __future__ import annotations

from typing import Any


def active_manager(
    user: Any,
    organization: Any,
    cache: dict[tuple, Any] | None,
) -> Any | None:
    """Return the caller's ACTIVE `OrganizationManager` row on
    `organization`, or None. Cached per-orchestrator so N capabilities
    on the same (user, org) collapse to a single query."""
    from apps.organizations.models import OrganizationManager

    key = ('org_manager', user.pk, organization.pk)
    if cache is not None and key in cache:
        return cache[key]
    manager = (
        OrganizationManager.objects
        .filter(user=user, organization=organization, status='active')
        .first()
    )
    if cache is not None:
        cache[key] = manager
    return manager
