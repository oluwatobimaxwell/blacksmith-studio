"""`CanAddProjects` — put a project in this workspace: start one here,
or move one in. Any kind of workspace, a personal one included."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.org.base import OrgCapability


@Capabilities.register
class CanAddProjects(OrgCapability):
    slug = 'can_add_projects'
    label = 'Add projects'
    description = 'Start a project in this workspace, or move one into it.'

    ALLOWED_ROLES = frozenset({'owner', 'admin'})
    DENIED_REASON = 'Only owners and admins can add projects to this workspace.'
