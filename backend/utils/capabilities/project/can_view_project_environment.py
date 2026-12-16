"""`CanViewProjectEnvironment` — reading a project's environments: their deployments, their logs, its running
services' logs and its servers. The project's managers, for now."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.project.base import ProjectCapability

__all__ = ['CanViewProjectEnvironment']


@Capabilities.register
class CanViewProjectEnvironment(ProjectCapability):
    slug = 'can_view_project_environment'
    description = "Read the project's deployments, their logs, its running services' logs and its servers."

    DENIED_REASON = "Only the project owner or an org owner / admin can see this project's environments."
