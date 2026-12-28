"""`DoneStage` — Done: the rules a ticket meets to enter it, in order, and the actions run as one enters and leaves."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.stages.base_stage import BaseStage
from apps.sprints.flow.lifecycle.stages.common.actions import StopTeammate
from apps.sprints.flow.lifecycle.stages.on_done.actions import AnnounceShipped, CloseGoal
from apps.sprints.flow.lifecycle.stages.on_done.rules import DoneChecks, PullRequestMerged
from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
from apps.sprints.models import TaskStatus


@StageRegistry.register
class DoneStage(BaseStage):
    status = TaskStatus.DONE
    rules = [PullRequestMerged, DoneChecks]
    entering = [StopTeammate, AnnounceShipped, CloseGoal]
