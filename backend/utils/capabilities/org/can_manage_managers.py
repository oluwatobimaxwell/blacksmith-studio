"""`CanManageManagers` — invite / remove other managers on the org."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.org.base import OrgCapability


@Capabilities.register
class CanManageManagers(OrgCapability):
    slug = 'can_manage_managers'
    label = 'Manage managers'
    description = "Invite and remove admins, instructors, and billing contacts."

    ALLOWED_ROLES = frozenset({'owner', 'admin'})
    DENIED_REASON = 'Only owners and admins can manage managers.'
