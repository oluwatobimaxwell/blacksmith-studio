"""`SpecReadyNotification` — the planning agent drafted a Flow ticket's spec: its owner reads and approves it."""

from __future__ import annotations

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.flow.flow_ticket_notification import FlowTicketNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class SpecReadyNotification(FlowTicketNotification):
    event = NotificationEvent.FLOW_SPEC_READY
    headline = 'Approve the spec for {ticket}'
    body = 'Its spec is drafted. Read it, change what is wrong, and approve it so the teammate can build it.'
    cta_label = 'Read the spec'
