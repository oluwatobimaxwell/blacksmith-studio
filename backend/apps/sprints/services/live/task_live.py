"""`TaskLive` — tickets, sent to the project's tabs when a change moves them."""

from __future__ import annotations

import logging
from typing import Any

from django.db.models import Q
from django.utils import timezone

from apps.sprints.services.live.my_tasks_live import MyTasksLive
from apps.sprints.task_extras import TaskExtras

__all__ = ['TaskLive']

logger = logging.getLogger(__name__)


class TaskLive:
    """Tickets as the API returns them, less `capabilities`.

    What a viewer may do is theirs alone and is scoped to the project, so
    no change to a ticket changes it: each tab keeps its own from when it
    loaded, and the rest is the same for everyone.

    A changed ticket goes out alone, for the page showing it, and with
    every other ticket on its sprint, for the lists: a list is sent whole
    so a tab shows the newest it has, whatever it missed.
    """

    def publish(self, task_id: Any) -> None:
        """Read afresh, so whatever was just saved is what goes out. Never
        raises: the rows are the record."""
        from apps.realtime_v2 import RealtimeBus

        from apps.sprints.models import Task
        from apps.sprints.serializers import TaskLiveSerializer

        try:
            task = Task.objects.select_related('sprint').get(pk=task_id)
            RealtimeBus.task_live.publish(
                task.sprint.project_id,
                'task',
                task_id=str(task.pk),
                task=TaskLiveSerializer(task).data,
            )
        except Exception:
            logger.warning('flow: could not send ticket %s', task_id, exc_info=True)
            return
        self.publish_sprint(task.sprint_id)

    def publish_qa(self, task: Any) -> None:
        """That the ticket's or the project session's checklist changed. Only that: each viewer reads it again, with
        what they may do to it. Never raises."""
        self._publish_subject(task, 'qa', 'the checklist')

    def publish_design_review(self, task: Any) -> None:
        """That the ticket's or the project session's design review changed: a verdict, or a note written, moved or
        drawn on. Each viewer reads it again, with what they may do. Never raises."""
        self._publish_subject(task, 'design_review', 'the design review')

    def publish_code_review(self, task: Any) -> None:
        """That the ticket's or the project session's review comments changed: one written or moved. Each viewer reads
        them again. Never raises."""
        self._publish_subject(task, 'code_review', 'the code review')

    @staticmethod
    def _publish_subject(task: Any, action: str, what: str) -> None:
        """That something on a ticket or a project session changed, named by `action`, for each viewer to read again.
        On a Flow board a check can change who a ticket waits on, so the board goes too."""
        from apps.realtime_v2 import RealtimeBus

        from apps.sprints.flow.services import FlowBoardLive
        from apps.sprints.utils.subject_ids import live_of, project_of

        try:
            project = project_of(task)
            RealtimeBus.task_live.publish(project.pk, action, **live_of(task))
        except Exception:
            logger.warning('flow: could not send %s of ticket %s', what, task.pk, exc_info=True)
            return
        FlowBoardLive().publish(project)

    def publish_sprint(self, sprint_id: Any) -> None:
        """Every ticket on the sprint, in the order the list endpoint gives them; on a Flow board those it shows."""
        from apps.realtime_v2 import RealtimeBus

        from apps.sprints.flow.services import FlowBoard, FlowMode
        from apps.sprints.models import BOARD_STATUSES, Sprint, Task
        from apps.sprints.serializers import TaskLiveSerializer
        from apps.sprints.utils.task_ordering import TaskOrdering

        try:
            sprint = Sprint.with_backlog.select_related('project').get(pk=sprint_id)
            on_board = FlowBoard.shown() if sprint.is_backlog and FlowMode.applies(sprint.project) else Q()
            tasks = TaskOrdering.ordered(
                Task.objects.filter(on_board, sprint=sprint)
                .select_related('sprint', 'sprint__project', 'assignee_user', 'created_by_user')
                .prefetch_related(*TaskExtras.prefetches()),
            )
            RealtimeBus.task_live.publish(
                sprint.project_id,
                'tasks',
                sprint_id=str(sprint.pk),
                at=timezone.now().isoformat(),
                tasks=TaskLiveSerializer(tasks, many=True).data,
                # What a list asked for no status shows, so the rule stays here.
                board_statuses=list(BOARD_STATUSES),
            )
        except Exception:
            logger.warning('flow: could not send the tickets of sprint %s', sprint_id, exc_info=True)
            return
        MyTasksLive().publish(sprint.project_id)
