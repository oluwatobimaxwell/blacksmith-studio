"""`BuildStage` — Build: the rules a ticket meets to enter it, in order, and the actions run as one enters and leaves."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.rules.stage_has_room import StageHasRoom
from apps.sprints.flow.lifecycle.stages.base_stage import BaseStage
from apps.sprints.flow.lifecycle.stages.on_build.actions import HandBackFindings, StartTeammate, StopTeammate
from apps.sprints.flow.lifecycle.stages.on_build.rules import (
    DependenciesFinished,
    HasOwner,
    OwnerHasShare,
    OwnerOnProject,
    SpecApproved,
)
from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
from apps.sprints.models import TaskStatus


@StageRegistry.register
class BuildStage(BaseStage):
    status = TaskStatus.BUILD
    rules = [SpecApproved, HasOwner, OwnerOnProject, DependenciesFinished, OwnerHasShare, StageHasRoom]
    entering = [HandBackFindings, StartTeammate]
    leaving = [StopTeammate]
