from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.plan.base import PlanCapability


@Capabilities.register
class CanCreate(PlanCapability):
    """The workspace's standing alone, no feature: an expired trial or a
    payment long past due stops new work, and says which."""

    slug = 'plan.can_create'
    description = 'Start new work: the trial has not ended and payment is not overdue.'
