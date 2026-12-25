"""`TaskLifecycle` — setting a ticket down and bringing it back: cancelling, promoting drafts, restoring and deleting."""

from __future__ import annotations

from django.db import transaction
from django.utils import timezone

from apps.sprints.flow.lifecycle.machine.flow_mover import FlowMover
from apps.sprints.flow.lifecycle.moves.flow_move import FlowMove
from apps.sprints.flow.services import FlowMode
from apps.sprints.models import (
    BOARD_STATUSES,
    SprintEventAction,
    Task,
    TaskStatus,
)
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.task_history.task_status_log import TaskStatusLog

__all__ = ['TaskLifecycle']


class TaskLifecycle:
    """Part of `TaskService`: setting a ticket down and bringing it back: cancelling, promoting drafts, restoring and deleting."""

    @staticmethod
    def _place(task: Task, status: str, *, actor: ActorContext) -> None:
        """Puts the ticket in `status` without saving it: on Flow through its state machine, as every Flow move goes."""
        if not FlowMode.applies(task.sprint.project):
            task.status = status
            return
        FlowMover.place(FlowMove(task, actor, force=True), status)

    @transaction.atomic
    def cancel_task(self, *, actor: ActorContext, task: Task) -> Task:
        """Set a task down. Used when a kickoff proposal is rejected,
        and when `split_task` replaces one task with two.

        This used to stamp a separate `archived_at` column, which gave
        a task two independent ways to be off the board and let the
        board and the set-aside drawer disagree about where one lived.
        `cancelled` already meant "work we put down"; there was never a
        second thing to say.

        `force` for the same reason `set_task_status` exempts
        cancelling from the active-sprint guard: putting work down is
        cleanup, and has to stay possible on a planned or completed
        sprint.
        """
        if task.status == TaskStatus.CANCELLED:
            return task
        return self.set_task_status(
            actor=actor,
            task=task,
            status=TaskStatus.CANCELLED,
            force=True,
        )

    @transaction.atomic
    def promote_drafts(self, *, actor: ActorContext, tasks: list[Task]) -> None:
        """Put a set of draft tasks on the board in one write, telling each
        assignee as `restore_task` does. It records no event of its own: the
        caller records the one change it is part of (a sprint committed),
        so the project's tabs hear about it once, not once per task."""
        drafts = [task for task in tasks if task.status == TaskStatus.DRAFT]
        if not drafts:
            return
        first = FlowMode.first_status(drafts[0].sprint.project)
        for task in drafts:
            self._place(task, first, actor=actor)
        Task.objects.filter(pk__in=[task.pk for task in drafts]).update(status=first, updated_at=timezone.now())
        for task in drafts:
            self.notify_promoted_from_draft(task=task, actor=actor, previous_status=TaskStatus.DRAFT)
        TaskStatusLog().record_many(drafts, from_status=TaskStatus.DRAFT)

    @transaction.atomic
    def restore_task(self, *, actor: ActorContext, task: Task) -> Task:
        """Bring a set-aside task back onto the board.

        `TODO` (the backlog on Flow) rather than whatever it was before: nothing records the
        prior status, and the honest place for work returning to the
        board is the start of it. Restoring something already on the
        board is a no-op rather than a reset, so a double-click cannot
        walk an in-review task back to the top.

        Bypasses the status machine deliberately. `set_task_status`
        guards on the sprint being active, which would make work
        un-restorable on exactly the completed sprints someone is most
        likely to be tidying up.
        """
        from apps.sprints.services.work_fence import WorkFence

        WorkFence.hold_for(task.sprint.project)
        if task.status in BOARD_STATUSES:
            return task
        self._onto_flow_board(actor, task)

        previous_status = task.status
        self._place(task, FlowMode.first_status(task.sprint.project), actor=actor)
        task.save(update_fields=['status', 'updated_at'])
        TaskStatusLog().record(task, from_status=previous_status)
        record_event(
            sprint=task.sprint,
            task=task,
            action=SprintEventAction.TASK_RESTORED,
            actor=actor,
            payload={
                'task_id': str(task.id),
                'title': task.title,
                'from_status': previous_status,
                'to_status': task.status,
            },
        )
        self.notify_promoted_from_draft(
            task=task,
            actor=actor,
            previous_status=previous_status,
        )
        return task

    @staticmethod
    def _onto_flow_board(actor: ActorContext, task: Task) -> None:
        """On Flow, a ticket set aside on a sprint from before the project moved comes back on the board, where Flow's
        work is, not on a sprint nobody sees any more."""
        from apps.sprints.services.tasks.project_backlog import ProjectBacklog
        from apps.sprints.services.tasks.task_move import TaskMove

        project = task.sprint.project
        if not FlowMode.applies(project) or task.sprint.is_backlog:
            return
        TaskMove().move(actor=actor, tasks=[task], target=ProjectBacklog().for_project(project))
        task.refresh_from_db()

    @transaction.atomic
    def delete_task(self, *, actor: ActorContext, task: Task) -> None:
        """Hard-delete a task, whatever state it is in.

        Deliberately unguarded: the caller owns their board, and a
        stuck or mistaken task in any column has to be removable.
        Cancelling is the reversible option and is what the UI leads
        with — this is the one that actually destroys the row.

        The event is written first, so the audit trail survives with a
        snapshot even though the task FK goes null. Everything hanging
        off the row (comments, PR links) goes with it.
        """
        sprint = task.sprint
        snapshot = {
            'task_id': str(task.id),
            'title': task.title,
            'priority': task.priority,
            'assignee_user_id': str(task.assignee_user_id) if task.assignee_user_id else None,
            'assignee_agent_slug': task.assignee_agent_slug or None,
        }
        # Write the event first so its `task` FK is still populated.
        # The FK column is SET_NULL on delete, so the event will keep
        # the payload but the column points to nothing once the task
        # is gone.
        record_event(
            sprint=sprint,
            task=task,
            action=SprintEventAction.TASK_DELETED,
            actor=actor,
            payload=snapshot,
        )
        task.delete()
