"""`TaskStatusWrite` — writing a ticket's new status once every gate has let it through: the row, its history, the
audit event and who is told."""

from __future__ import annotations

from django.utils import timezone

from apps.sprints.flow.services.stage_queue import StageQueue
from apps.sprints.models import CLOSED_STATUSES, SprintEventAction, Task, TaskStatus
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.task_history.task_status_log import TaskStatusLog
from apps.sprints.services.tasks.task_service.task_notifications import TaskNotifications


class TaskStatusWrite:
    def write(
        self,
        task: Task,
        *,
        previous: str,
        actor: ActorContext,
        completion_note: str = '',
        closing_merged: bool = False,
        merge_warning: str | None = None,
    ) -> Task:
        """`task.status` holds the new status already; `previous` is the one it left. `merge_warning` is set on the
        instance, not persisted: the walkthrough-close tool reads it aloud."""
        updates = ['status']
        if task.status in CLOSED_STATUSES and task.expedite:
            # Urgency ends when the work does: a ticket restored or reopened later comes back as ordinary work.
            task.expedite = False
            updates.append('expedite')
        if task.status == TaskStatus.DONE:
            task.completed_at = timezone.now()
            updates.append('completed_at')
            if completion_note and not task.github_pr_number:
                # The no-pull-request close keeps its note on the row.
                task.completion_note = completion_note
                updates.append('completion_note')
        elif previous == TaskStatus.DONE:
            task.completed_at = None
            updates.append('completed_at')

        task.save(update_fields=[*updates, 'updated_at'])
        # A wait for the stage it is in now is over; a wait for any other is let go.
        StageQueue.settle(task)
        TaskStatusLog().record(task, from_status=previous)
        record_event(
            sprint=task.sprint,
            task=task,
            action=SprintEventAction.TASK_STATUS_CHANGED,
            actor=actor,
            payload={'from': previous, 'to': task.status},
        )
        TaskNotifications().notify_promoted_from_draft(task=task, actor=actor, previous_status=previous)
        if closing_merged:
            from apps.github.services.code_review import MergedPrDone

            MergedPrDone.note(task, user=actor.user)
        if merge_warning:
            task.merge_warning = merge_warning
        return task
