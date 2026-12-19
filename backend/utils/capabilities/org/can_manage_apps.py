"""`CanManageApps` — install, change, suspend and remove the apps of the workspace."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.org.base import OrgCapability


@Capabilities.register
class CanManageApps(OrgCapability):
    slug = 'can_manage_apps'
    label = 'Manage apps'
    description = 'Install, change, suspend and remove the apps of the workspace.'

    ALLOWED_ROLES = frozenset({'owner', 'admin'})
    DENIED_REASON = 'Only owners and admins can manage apps.'
