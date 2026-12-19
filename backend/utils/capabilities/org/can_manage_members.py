"""`CanManageMembers` — invite / remove members on an org."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.org.base import OrgCapability


@Capabilities.register
class CanManageMembers(OrgCapability):
    slug = 'can_manage_members'
    label = 'Manage members'
    description = "Invite, remove, and re-assign the org's members."

    ALLOWED_ROLES = frozenset({'owner', 'admin', 'instructor'})
    NEEDS_MEMBERS = True
    DENIED_REASON = 'Only owners, admins, and instructors can manage members.'
