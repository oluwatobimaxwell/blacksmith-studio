"""`CanManageTeamProjects` — link / unlink / configure the org's
projects."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.org.base import OrgCapability


@Capabilities.register
class CanManageTeamProjects(OrgCapability):
    slug = 'can_manage_team_projects'
    label = 'Manage projects'
    description = "Create, link, and unlink the org's team projects."

    ALLOWED_ROLES = frozenset({'owner', 'admin'})
    NEEDS_MEMBERS = True
    DENIED_REASON = 'Only owners and admins can manage team projects.'
