"""`CanManageBilling` — view + edit the org's billing (plan, seats,
invoices)."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.org.base import OrgCapability


@Capabilities.register
class CanManageBilling(OrgCapability):
    slug = 'can_manage_billing'
    label = 'Manage billing'
    description = "View and edit the org's plan, seats, and invoices."

    ALLOWED_ROLES = frozenset({'owner', 'admin', 'billing'})
    DENIED_REASON = (
        'Only owners, admins, and billing managers can manage billing.'
    )
