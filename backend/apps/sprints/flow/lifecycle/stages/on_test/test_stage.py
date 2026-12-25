"""`TestStage` — Test: the rules a ticket meets to enter it, in order, and the actions run as one enters and leaves."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.rules.stage_has_room import StageHasRoom
from apps.sprints.flow.lifecycle.stages.base_stage import BaseStage
from apps.sprints.flow.lifecycle.stages.on_test.actions import QueueReview, RunTestAgent
from apps.sprints.flow.lifecycle.stages.on_test.rules import HasSomethingToReview
from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
from apps.sprints.models import TaskStatus


@StageRegistry.register
class TestStage(BaseStage):
    status = TaskStatus.TEST
    needs_owner = True
    rules = [StageHasRoom, HasSomethingToReview]
    entering = [QueueReview, RunTestAgent]
