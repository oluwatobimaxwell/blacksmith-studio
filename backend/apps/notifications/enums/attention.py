"""The kinds that put a number on the bell.

Digests and activity stay in the inbox but are left off the badge: a
badge that counts everything stops meaning "something needs you".
"""

from __future__ import annotations

from apps.notifications.enums.events import NotificationEvent

__all__ = ['ATTENTION_EVENT_KINDS']

ATTENTION_EVENT_KINDS: frozenset[str] = frozenset(
    event.value for event in (
        NotificationEvent.PR_REVIEW_COMPLETED,
        NotificationEvent.PR_REVIEW_NO_CHANGES,
        NotificationEvent.CHANNEL_MENTIONED,
        NotificationEvent.MEETING_MISSED,
        NotificationEvent.SPRINT_STARTED,
        NotificationEvent.SPRINT_COMPLETED,
        NotificationEvent.SPRINT_ENDING_SOON,
        NotificationEvent.SPRINT_MISSED_RETRO,
        NotificationEvent.TASK_ASSIGNED,
        NotificationEvent.FLOW_INTENT_READY,
        NotificationEvent.FLOW_SPEC_READY,
        NotificationEvent.FLOW_READY_TO_MERGE,
        NotificationEvent.FLOW_NEEDS_YOU,
        NotificationEvent.FLOW_WAIT_ENDED,
    )
)
