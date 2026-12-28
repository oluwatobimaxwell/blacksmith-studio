"""`SpecsStage` — Specs: the rules a ticket meets to enter it, in order, and the actions run as one enters and leaves."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.rules.stage_has_room import StageHasRoom
from apps.sprints.flow.lifecycle.stages.base_stage import BaseStage
from apps.sprints.flow.lifecycle.stages.common.actions import StopTeammate
from apps.sprints.flow.lifecycle.stages.on_specs.actions import AskSpecApproval, DraftSpec, ReviewSpec
from apps.sprints.flow.lifecycle.stages.on_specs.rules import IntentApproved
from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
from apps.sprints.models import TaskStatus


@StageRegistry.register
class SpecsStage(BaseStage):
    status = TaskStatus.SPECS
    needs_owner = True
    rules = [IntentApproved, StageHasRoom]
    entering = [StopTeammate, DraftSpec, AskSpecApproval, ReviewSpec]
