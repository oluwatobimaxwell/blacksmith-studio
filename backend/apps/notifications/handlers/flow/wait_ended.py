"""`WaitEndedNotification` — a move somebody asked for waited in a stage's queue, and when there was room another rule
refused it: whoever asked reads why, as the ticket no longer shows it waiting."""

from __future__ import annotations

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.flow.flow_ticket_notification import FlowTicketNotification
from apps.notifications.handlers.registry import register_handler
from apps.sprints.models import TaskStatus


@register_handler
class WaitEndedNotification(FlowTicketNotification):
    event = NotificationEvent.FLOW_WAIT_ENDED
    headline = '{ticket} stopped waiting for {stage}'
    body = '{reason} Move it again once that is sorted.'
    cta_label = 'Open the ticket'

    @staticmethod
    def _words(task, context) -> dict[str, str]:
        words = FlowTicketNotification._words(task, context)
        stage = context.get('stage', '')
        label = TaskStatus(stage).label if stage in TaskStatus.values else 'its next stage'
        reason = (context.get('reason') or '').strip()
        return {**words, 'stage': label, 'reason': reason or 'The move was refused once there was room.'}
