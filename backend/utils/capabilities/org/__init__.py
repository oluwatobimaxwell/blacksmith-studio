"""Org-scoped capabilities. Importing this package pulls each module
for its `Capabilities.register` side effect — the orchestrator can
then look every capability up by slug.

`OrgCapability` is re-exported so future capabilities (in this
package or in downstream apps) can subclass it directly."""

from ._helpers import active_manager
from .base import OrgCapability
from .can_add_projects import CanAddProjects
from .can_manage_apps import CanManageApps
from .can_manage_jobs import CanManageJobs
from .can_manage_machines import CanManageMachines
from .can_manage_billing import CanManageBilling
from .can_manage_managers import CanManageManagers
from .can_manage_members import CanManageMembers
from .can_manage_org_danger import CanManageOrgDanger
from .can_manage_org_settings import CanManageOrgSettings
from .can_manage_programs import CanManagePrograms
from .can_manage_team_projects import CanManageTeamProjects

__all__ = [
    'active_manager',
    'CanAddProjects',
    'CanManageApps',
    'CanManageJobs',
    'CanManageMachines',
    'CanManageBilling',
    'CanManageManagers',
    'CanManageMembers',
    'CanManageOrgDanger',
    'CanManageOrgSettings',
    'CanManagePrograms',
    'CanManageTeamProjects',
    'OrgCapability',
]
