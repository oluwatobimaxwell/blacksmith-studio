"""`AnnounceShipped` — the ticket is done: everyone on the project is told it shipped, in the app and by email."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.work.flow_notices import FlowNotices
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class AnnounceShipped(BaseAction):
    kind = FlowActionKind.EMAIL
    summary = 'Tell the project the ticket shipped.'
    built = True

    def run(self, step: FlowStep) -> ActionResult:
        from apps.notifications.enums import NotificationEvent

        FlowNotices().tell_project(step.task, NotificationEvent.FLOW_TICKET_SHIPPED)
        return ActionResult()
