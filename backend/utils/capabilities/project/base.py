"""`ProjectCapability` — intermediate base for capabilities scoped
to a project.

Handles the two sources of authority every project capability
shares:

  1. Project owner (`project.user_id`) — always passes.
  2. Active OWNER / ADMIN manager on `project.organization` — passes
     when the manager's role is in the subclass's `ALLOWED_ORG_ROLES`.

Subclasses tweak `ALLOWED_ORG_ROLES` when they want a different
org-role set (e.g. instructors gaining a project-scoped surface).
For most cases the default owner+admin matches the top-tier
governance model set by the org side.
"""

from __future__ import annotations

from typing import Any, ClassVar

from utils.capabilities.base import Capability
from utils.capabilities.result import CapabilityResult
from utils.capabilities.workspace_members import deny_without_members
from utils.capabilities.project._helpers import active_org_manager_for_project, is_project_owner


class ProjectCapability(Capability):
    #: Org manager roles that pass the check when the caller isn't
    #: the project owner. Owner+admin by default — matches the
    #: `can_manage_team_projects` allowlist on the org side.
    ALLOWED_ORG_ROLES: ClassVar[frozenset[str]] = frozenset(
        {'owner', 'admin'},
    )

    #: Whether the project owner (`project.user_id`) is a valid
    #: source of authority. On by default; a per-apprentice
    #: capability (e.g. "complete my own onboarding") that only
    #: makes sense for the seat itself can turn it off.
    OWNER_ALLOWED: ClassVar[bool] = True

    #: Only for a project in a workspace with members (not a personal one).
    NEEDS_MEMBERS: ClassVar[bool] = False

    #: Denial message when neither source qualifies. Kept short and
    #: user-facing — surfaces in 403 bodies and tooltips.
    DENIED_REASON: ClassVar[str] = (
        'You do not have permission to manage this project.'
    )

    def evaluate(self, user: Any, **scope: Any) -> CapabilityResult:
        project = scope.get('project')
        cache = scope.get('_cache')
        if project is None:
            return CapabilityResult.deny('No project in scope.')
        if self.NEEDS_MEMBERS and not project.organization.has_members:
            return deny_without_members()

        if self.OWNER_ALLOWED and is_project_owner(user, project):
            return CapabilityResult.allow()

        manager = active_org_manager_for_project(
            user, project, cache, roles=self.ALLOWED_ORG_ROLES,
        )
        if manager is not None:
            return CapabilityResult.allow()

        return CapabilityResult.deny(self.DENIED_REASON)
