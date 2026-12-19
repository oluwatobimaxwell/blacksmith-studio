"""`CanManageJobs` — post jobs and run hiring for them. Owners and admins
run every job; an instructor sees and does only what their part on a
job's hiring team allows (`JobAccess`)."""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.org.base import OrgCapability


@Capabilities.register
class CanManageJobs(OrgCapability):
    slug = 'can_manage_jobs'
    label = 'Manage jobs'
    description = 'Post jobs and manage who applies to them.'

    ALLOWED_ROLES = frozenset({'owner', 'admin', 'instructor'})
    DENIED_REASON = 'Only owners, admins and instructors can post jobs.'
