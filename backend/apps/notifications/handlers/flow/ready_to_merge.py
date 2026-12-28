"""`ReadyToMergeNotification` — a Flow ticket reached Deploy, its review, CI and test cases passed: its owner merges it."""

from __future__ import annotations

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.flow.flow_ticket_notification import FlowTicketNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class ReadyToMergeNotification(FlowTicketNotification):
    event = NotificationEvent.FLOW_READY_TO_MERGE
    headline = '{ticket} is ready to merge'
    body = 'Its review, CI and test cases passed. Look it over and merge it to ship it.'
    cta_label = 'Review and merge'
