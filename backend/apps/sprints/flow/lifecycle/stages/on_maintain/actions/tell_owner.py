"""`TellOwner` — a ticket was raised into Maintain: its owner is told to triage it, or everyone on the project when it
has none yet."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.work.flow_notices import FlowNotices
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class TellOwner(BaseAction):
    kind = FlowActionKind.EMAIL
    summary = 'Tell the owner a ticket needs looking after.'
    built = True

    def run(self, step: FlowStep) -> ActionResult:
        from apps.notifications.enums import NotificationEvent

        notices, event = FlowNotices(), NotificationEvent.FLOW_TICKET_IN_MAINTAIN
        if notices.tell_owner(step.task, event):
            return ActionResult()
        notices.tell_project(step.task, event)
        return ActionResult(message='The ticket has no owner yet, so everyone on the project was told.')
