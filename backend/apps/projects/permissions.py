"""DRF permission bridges for project-scoped capabilities.

Mirrors the pattern from `apps/organizations/permissions.py` — a
`_HasProjectCapability` base lifts the project id off the view's URL
kwargs, resolves the `Project`, and hands it to the capability as
`scope['project']`. Concrete subclasses just set a `capability_slug`.

A missing or unknown project id yields an empty scope so the
capability denies with its "no project in scope" reason (403),
matching the legacy 403 behaviour of raw-role permissions.

Public exports:

  - `CanManageProjectPermission` — the `can_manage_project`
    capability (project owner OR org owner / admin) applied via DRF
    permission_classes.

Add new subclasses here as new project capabilities land.
"""

from __future__ import annotations

from utils.capabilities import HasCapability


_PROJECT_CACHE_ATTR = '_hpc_project'


class _HasProjectCapability(HasCapability):
    """Base for project-scoped capability permissions. Reads the
    project id off `view.kwargs` — default kwarg name `project_id`;
    override with `view.project_url_kwarg` for endpoints rooted at a
    different segment (e.g. `pk` on a `RetrieveAPIView`).

    When the project id in the URL doesn't match a real row, the
    permission allows the request through so the view can surface a
    404 — a 403 on an unknown resource leaks its non-existence to a
    stranger who happens to guess the wrong id. Semantics match the
    org-side bridge.
    """

    def has_permission(self, request, view):
        from apps.projects.models import Project

        project_id = view.kwargs.get(
            getattr(view, 'project_url_kwarg', 'project_id'),
        )
        if project_id:
            project = Project.objects.filter(pk=project_id).first()
            setattr(view, _PROJECT_CACHE_ATTR, project)
            if project is None:
                # Let the view surface a 404 instead of gating 403 —
                # a stranger poking at unknown ids should not be able
                # to tell existent-and-forbidden apart from missing.
                return True
        return super().has_permission(request, view)

    def get_scope(self, request, view, obj):
        from apps.projects.models import Project

        # `obj` from `has_object_permission` may already be a
        # Project — prefer it over another DB round-trip.
        if isinstance(obj, Project):
            return {'project': obj}
        project = getattr(view, _PROJECT_CACHE_ATTR, None)
        if project is not None:
            return {'project': project}
        project_id = view.kwargs.get(
            getattr(view, 'project_url_kwarg', 'project_id'),
        )
        if not project_id:
            return {}
        # Fallback for callers (e.g. tests) that reach `get_scope`
        # without going through `has_permission` first.
        project = Project.objects.filter(pk=project_id).first()
        return {'project': project} if project else {}


class CanManageProjectPermission(_HasProjectCapability):
    """`can_manage_project` — rename, archive, delete the project,
    change its linked repo, reset setup, manage the roster. Project
    owner OR org owner / admin of `project.organization` allowed."""

    capability_slug = 'can_manage_project'


class CanViewProjectPermission(_HasProjectCapability):
    """`can_view_project` — read-only visibility on a project.
    Project owner OR org owner / admin / instructor allowed. Use for
    surfaces that need instructor read access (roster GET, standups
    feed) but not write authority."""

    capability_slug = 'can_view_project'
