"""`TicketInMaintainNotification` — a ticket was raised into Maintain: whoever looks after it triages it, and takes it to
Plan when it needs work."""

from __future__ import annotations

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.flow.flow_ticket_notification import FlowTicketNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class TicketInMaintainNotification(FlowTicketNotification):
    event = NotificationEvent.FLOW_TICKET_IN_MAINTAIN
    headline = '{ticket} needs triage'
    body = 'It was raised in Maintain on {project}. Look at it, and move it to Plan when it needs work.'
    cta_label = 'Triage the ticket'
