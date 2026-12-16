"""Concrete project capabilities.

  * `CanManageProject` — write authority (rename, archive, delete,
    change repo, reset setup, manage the roster). Project owner OR
    org owner / admin.
  * `CanViewProject` — read-only visibility. Project owner OR org
    owner / admin / instructor. Powers surfaces (roster GET,
    standups feed) that need instructor read access but not write
    authority.

Both live in this file so the module footprint stays small — the
capability layer is intentionally boring; new capabilities plug in
by subclassing `ProjectCapability` and tweaking the two class-vars.
"""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.project.base import ProjectCapability


@Capabilities.register
class CanManageProject(ProjectCapability):
    slug = 'can_manage_project'
    description = (
        'Rename, archive, delete the project, change its mode, change '
        'its linked repo, reset setup, and manage the roster.'
    )

    DENIED_REASON = (
        'Only the project owner or an org owner / admin '
        'can manage this project.'
    )


@Capabilities.register
class CanViewProject(ProjectCapability):
    """Read-only visibility on a project. Complement to
    `CanManageProject` — same "project owner passes" seam, plus
    instructor added to the allowed org roles so member-insight
    reads (roster, standups feed, growth) reach the seat that
    coaches the apprentice without gating them behind write
    authority."""

    slug = 'can_view_project'
    description = (
        "Read this project's roster, activity feed, and other member "
        'insight — the read-only counterpart to can_manage_project.'
    )

    ALLOWED_ORG_ROLES = frozenset({'owner', 'admin', 'instructor'})
    DENIED_REASON = (
        'Only the project owner or an org owner / admin / instructor '
        'can view this project.'
    )
