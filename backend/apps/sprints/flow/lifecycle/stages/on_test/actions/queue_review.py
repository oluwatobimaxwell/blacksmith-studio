"""`QueueReview` — queue the AI code review of the pull request. Not built yet."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class QueueReview(BaseAction):
    kind = FlowActionKind.AGENT
    summary = 'Queue the AI code review of the pull request.'
