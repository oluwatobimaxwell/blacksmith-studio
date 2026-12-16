"""`CanManageProjectEnvironment` — changing a project's environments: adding and changing them, their variables and the
commands run on its servers. The project's managers, for now."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.project.base import ProjectCapability

__all__ = ['CanManageProjectEnvironment']


@Capabilities.register
class CanManageProjectEnvironment(ProjectCapability):
    slug = 'can_manage_project_environment'
    description = "Add and change the project's environments, set their variables and run commands on its servers."

    DENIED_REASON = "Only the project owner or an org owner / admin can change this project's environments."
