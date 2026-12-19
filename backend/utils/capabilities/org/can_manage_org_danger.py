"""`CanManageOrgDanger` — one-way destructive actions (rename slug,
transfer, delete)."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.org.base import OrgCapability


@Capabilities.register
class CanManageOrgDanger(OrgCapability):
    slug = 'can_manage_org_danger'
    label = 'Rename, transfer, or delete workspace'
    description = "Rename the slug, transfer ownership, delete the org."

    ALLOWED_ROLES = frozenset({'owner', 'admin'})
    DENIED_REASON = (
        'Only owners and admins can perform destructive organisation actions.'
    )
