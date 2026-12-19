"""`CanManageOrgSettings` — edit the org's general settings (name,
slug, branding)."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.org.base import OrgCapability


@Capabilities.register
class CanManageOrgSettings(OrgCapability):
    slug = 'can_manage_org_settings'
    label = 'Edit workspace settings'
    description = "Edit the org's general settings (name, slug, identity)."

    ALLOWED_ROLES = frozenset({'owner', 'admin'})
    DENIED_REASON = 'Only owners and admins can edit organisation settings.'
