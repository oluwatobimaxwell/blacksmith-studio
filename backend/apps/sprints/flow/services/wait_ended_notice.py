"""`WaitEndedNotice` — telling whoever asked for a move that its wait in a stage's queue ended with the move refused, and
why (`WaitEndedNotification`)."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.work.flow_notices import FlowNotices
from apps.sprints.models import StageQueueEntry, Task

__all__ = ['WaitEndedNotice']


class WaitEndedNotice:
    @staticmethod
    def tell(entry: StageQueueEntry, task: Task) -> None:
        from apps.notifications.enums import NotificationEvent
        from apps.notifications.services import NotificationService

        if entry.asked_by is None:
            return
        NotificationService().notify(
            user=entry.asked_by,
            event=NotificationEvent.FLOW_WAIT_ENDED,
            context={**FlowNotices.context(task), 'stage': entry.stage, 'reason': entry.said},
            subject_id=f'{task.pk}:wait:{entry.pk}',
        )
