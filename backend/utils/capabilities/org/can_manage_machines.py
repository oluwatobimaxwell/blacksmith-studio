"""`CanManageMachines` — link, rename and remove the machines the workspace's previews run on."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.org.base import OrgCapability


@Capabilities.register
class CanManageMachines(OrgCapability):
    slug = 'can_manage_machines'
    label = 'Manage machines'
    description = "Link, rename and remove the machines the workspace's previews run on."

    ALLOWED_ROLES = frozenset({'owner', 'admin'})
    DENIED_REASON = 'Only owners and admins can manage machines.'
