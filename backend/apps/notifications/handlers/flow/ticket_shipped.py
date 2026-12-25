"""`TicketShippedNotification` — a Flow ticket is done: everyone on the project hears it shipped."""

from __future__ import annotations

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.flow.flow_ticket_notification import FlowTicketNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class TicketShippedNotification(FlowTicketNotification):
    event = NotificationEvent.FLOW_TICKET_SHIPPED
    headline = '{ticket} shipped'
    body = 'Its pull request is merged into {project}.'
