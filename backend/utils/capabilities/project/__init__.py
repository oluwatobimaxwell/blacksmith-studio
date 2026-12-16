"""Project-scoped capabilities. Importing this package pulls each
module for its `Capabilities.register` side effect — the orchestrator
can then look every capability up by slug.

`ProjectCapability` is re-exported so future capabilities (in this
package or in downstream apps) can subclass it directly."""

from .base import ProjectCapability
from .can_manage_conversation import CanManageConversation
from .can_manage_project import CanManageProject, CanViewProject
from .can_manage_project_environment import CanManageProjectEnvironment
from .can_manage_project_members import CanManageProjectMembers
from .can_manage_sprints import CanManageSprints
from .can_view_project_environment import CanViewProjectEnvironment

__all__ = [
    'CanManageConversation',
    'CanManageProject',
    'CanManageProjectEnvironment',
    'CanManageProjectMembers',
    'CanManageSprints',
    'CanViewProject',
    'CanViewProjectEnvironment',
    'ProjectCapability',
]
