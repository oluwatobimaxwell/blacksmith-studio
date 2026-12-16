"""Internal helpers shared by every project capability.

Two sources of authority on a project:
  1. The project owner (`project.user_id`).
  2. An active OWNER / ADMIN manager on `project.organization`.

The lookups are cached per-orchestrator via the shared `_cache` dict
so N capabilities on the same (user, project) collapse to one query
per source rather than one per capability.
"""

from __future__ import annotations

from typing import Any


def is_project_owner(user: Any, project: Any) -> bool:
    """True when `user` is the project's stored owner
    (`project.user_id`). Cheap — pure attribute compare, no cache
    key needed."""
    user_pk = getattr(user, 'pk', None)
    return user_pk is not None and project.user_id == user_pk


def active_org_manager_for_project(
    user: Any,
    project: Any,
    cache: dict[tuple, Any] | None,
    *,
    roles: frozenset[str],
) -> Any | None:
    """Return the caller's active `OrganizationManager` row on the
    project's org when the role is in `roles`, else None. Cached on
    `(user_pk, org_pk, roles)` so different capabilities asking for
    the same role set share the query."""
    from apps.organizations.models import OrganizationManager

    user_pk = getattr(user, 'pk', None)
    if user_pk is None or project.organization_id is None:
        return None
    key = (
        'project_org_manager',
        user_pk,
        project.organization_id,
        tuple(sorted(roles)),
    )
    if cache is not None and key in cache:
        return cache[key]
    manager = (
        OrganizationManager.objects
        .filter(
            user_id=user_pk,
            organization_id=project.organization_id,
            status='active',
            role__in=roles,
        )
        .first()
    )
    if cache is not None:
        cache[key] = manager
    return manager
