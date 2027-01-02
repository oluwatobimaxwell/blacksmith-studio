"""`NeedsYouNotification` — a Flow ticket's agent could not see its stage through by itself and handed it back: its
owner reads why and takes it from there."""

from __future__ import annotations

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.flow.flow_ticket_notification import FlowTicketNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class NeedsYouNotification(FlowTicketNotification):
    event = NotificationEvent.FLOW_NEEDS_YOU
    headline = '{ticket} needs you'
    body = '{reason} Nothing moves it on by itself until you unblock it.'
    cta_label = 'Open the ticket'

    @staticmethod
    def _words(task, context) -> dict[str, str]:
        words = FlowTicketNotification._words(task, context)
        reason = (task.blocked_reason if task is not None else '').strip()
        return {**words, 'reason': reason or 'Its agent handed it back to you.'}
