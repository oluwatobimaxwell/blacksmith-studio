"""`IntentReadyNotification` — the planning agent drafted a Flow ticket's intent: its owner reads and approves it."""

from __future__ import annotations

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.flow.flow_ticket_notification import FlowTicketNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class IntentReadyNotification(FlowTicketNotification):
    event = NotificationEvent.FLOW_INTENT_READY
    headline = 'Approve the intent for {ticket}'
    body = 'Its intent is drafted. Read it, change what is wrong, and approve it so the spec can be written.'
    cta_label = 'Read the intent'
