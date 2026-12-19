"""`CanManagePrograms` — run cohorts and work trials. Instructors may;
which programs they see is narrowed by `ProgramService.visible_to`."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.org.base import OrgCapability


@Capabilities.register
class CanManagePrograms(OrgCapability):
    slug = 'can_manage_programs'
    label = 'Manage cohorts and work trials'
    description = 'Create and run cohorts and work trials.'

    ALLOWED_ROLES = frozenset({'owner', 'admin', 'instructor'})
    DENIED_REASON = 'Only owners, admins, and instructors can run cohorts and work trials.'
