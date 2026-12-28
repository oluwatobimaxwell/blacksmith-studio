"""`CancelledStage` — Cancelled: no rules to enter it, and the work on the ticket stops as it does."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.stages.base_stage import BaseStage
from apps.sprints.flow.lifecycle.stages.common.actions import StopTeammate
from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
from apps.sprints.models import TaskStatus


@StageRegistry.register
class CancelledStage(BaseStage):
    status = TaskStatus.CANCELLED
    entering = [StopTeammate]
