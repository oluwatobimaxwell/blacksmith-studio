"""`CanManageProjectMembers` — add and remove the people on a project.
Whoever can manage the project, in a workspace that has members."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.project.base import ProjectCapability


@Capabilities.register
class CanManageProjectMembers(ProjectCapability):
    slug = 'can_manage_project_members'
    description = "Add and remove the people on this project."

    NEEDS_MEMBERS = True
    DENIED_REASON = 'Only the project owner or an org owner / admin can manage members.'
