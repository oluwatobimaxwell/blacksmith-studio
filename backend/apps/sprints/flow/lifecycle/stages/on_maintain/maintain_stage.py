"""`MaintainStage` — Maintain: the rules a ticket meets to enter it, in order, and the actions run as one enters and leaves."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.stages.base_stage import BaseStage
from apps.sprints.flow.lifecycle.stages.on_maintain.actions import TellOwner
from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
from apps.sprints.models import TaskStatus


@StageRegistry.register
class MaintainStage(BaseStage):
    status = TaskStatus.MAINTAIN
    entering = [TellOwner]
