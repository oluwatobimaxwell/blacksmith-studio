"""`TaskStatusChanges` — moving a ticket through its statuses, the gates in front of each, and the reviews a move asks for."""

from __future__ import annotations

from django.db import transaction

from apps.sprints.flow.lifecycle.machine.flow_mover import FlowMover
from apps.sprints.flow.lifecycle.moves.flow_move import FlowMove
from apps.sprints.flow.lifecycle.status_change import DoneGates, ReviewEntryGate, TaskStatusWrite
from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
from apps.sprints.flow.services import FlowEntry, FlowMode
from apps.sprints.flow.services.no_room import NoRoom
from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.models import REVIEWING_STATUSES, Task, TaskStatus
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import TaskMutationError

__all__ = ['TaskStatusChanges']


class TaskStatusChanges:
    """Part of `TaskService`: moving a ticket through its statuses, the gates in front of each, and the reviews a move asks for."""

    def set_task_status(
        self,
        *,
        actor: ActorContext,
        task: Task,
        status: str,
        force: bool = False,
        completion_note: str = '',
        merging: bool = False,
        holds: bool = False,
        approved_part: str = '',
    ) -> Task:
        """Move a task to `status` (`_move`). `holds`: the move is asked for (by a person, an agent, or the work moving
        on), so a Flow stage with no room holds the ticket in its queue, written once the refused move has rolled back,
        and its refusal says where the ticket waits. A caller whose own transaction undoes a refusal leaves it off.
        `approved_part`: the move is the one approving that draft part asks (`StageQueue.hold`)."""
        try:
            return self._move(
                actor=actor, task=task, status=status, force=force, completion_note=completion_note, merging=merging,
            )
        except NoRoom as refused:
            if holds:
                queue = StageRegistry.of(refused.stage).queue(task.sprint.project)
                place = queue.hold(
                    task, actor=actor, forced=force, source=refused.source, approved_part=approved_part,
                )
                if place:
                    refused.waits(place)
            raise

    @transaction.atomic
    def _move(
        self,
        *,
        actor: ActorContext,
        task: Task,
        status: str,
        force: bool,
        completion_note: str,
        merging: bool,
    ) -> Task:
        """Move a task to `status`: on Flow through its state machine (`FlowMover`), on sprints through the gates
        below. By policy
        any engineer can flip any task — accountability sits in the
        audit log, not in access control. `force=True` bypasses the
        "sprint must be active" guard AND the review gates; reserved
        for admin / carry-over. Two transitions clear that guard
        without it and keep every gate: cancelling, and the last step
        out of a walkthrough.

        `completion_note` is consumed by the `DONE` gate when the task
        has no linked PR — it's the user's written explanation of what
        they did to complete the work, persisted on the row.

        `merging`: the ticket closes as part of merging its pull request
        from the app, the one way a Flow ticket with an open pull request
        reaches Done.
        """
        if status not in TaskStatus.values:
            raise TaskMutationError(f'Unknown task status {status!r}.')
        # On Flow every decision below, and the history written, reads the status as it is now, under the board's lock.
        FlowEntry.lock(task)
        if task.status == status:
            return task
        from apps.github.services.code_review import MergedPrDone

        # GitHub has merged the work already: every check in front of Done only leaves the board wrong. The ticket says
        # it went through without them instead.
        closing_merged = status == TaskStatus.DONE and not force and MergedPrDone.applies(task)
        force = force or closing_merged
        flow = FlowMode.applies(task.sprint.project)
        if not flow and status in FlowStages.FLOW_ONLY:
            raise TaskMutationError(
                f'Only a Flow project has a {TaskStatus(status).label} column, so a ticket cannot move there.'
            )
        self._require_movable(task, status, force=force)
        note = (completion_note or '').strip()
        if flow:
            move = FlowMove(
                task, actor, force=force, completion_note=note, closing_merged=closing_merged, merging=merging
            )
            return FlowMover().move(move, status)
        return self._move_on_sprint(task, status, actor=actor, force=force, note=note, closing_merged=closing_merged)

    def _require_movable(self, task: Task, status: str, *, force: bool) -> None:
        """What holds a move in either mode: a locked blueprint ticket, and a sprint that is not running."""
        # A blueprint project opens a developer's tasks one at a time. Only leaving To do for work is held: cancelling
        # or redrafting a locked task stays possible, and `force` is staff's way past.
        if not force and status not in (TaskStatus.CANCELLED, TaskStatus.DRAFT):
            self.require_open(task)
        # Cancelling is exempt from the active-sprint guard: setting work down is cleanup, and it has to stay possible
        # on a planned or completed sprint. So is the last step out of a walkthrough: its review passed while the
        # sprint was live, and the expiry sweep forces exactly this move when nobody answers. Every gate in front of
        # `done` still runs.
        cancelling = status == TaskStatus.CANCELLED
        finishing_walkthrough = task.status == TaskStatus.WALKTHROUGH and status == TaskStatus.DONE
        if not force and not cancelling and not finishing_walkthrough and not task.sprint.takes_work:
            raise TaskMutationError(
                'This ticket is on a sprint that is not running, so it '
                f'cannot be moved to {status.replace("_", " ")}. Move '
                'it to the running sprint first.',
            )

    def _move_on_sprint(
        self, task: Task, status: str, *, actor: ActorContext, force: bool, note: str, closing_merged: bool
    ) -> Task:
        """A sprint ticket's move: its gates, then the write. Flow's moves go through `FlowMover` instead."""
        if status in REVIEWING_STATUSES and not force:
            ReviewEntryGate.check(task)
        if not force:
            from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

            # Into QA or design review only once the checks before them are passed.
            stage_refusal = TaskStageRouter().refusal_to_enter(task, status)
            if stage_refusal:
                raise TaskMutationError(stage_refusal)
        merge_warning = None
        if status == TaskStatus.DONE and not force:
            merge_warning = DoneGates().check(task, completion_note=note)
        previous = task.status
        task.status = status
        return TaskStatusWrite().write(
            task,
            previous=previous,
            actor=actor,
            completion_note=note,
            closing_merged=closing_merged,
            merge_warning=merge_warning,
        )

    def reopen(self, *, actor: ActorContext, task: Task) -> Task:
        """Take back accepting a ticket: it goes back to where it waited to be accepted (`TaskStageRouter.reopened`),
        with every check it passed kept, so it can be accepted again at once. Not once its pull request is merged:
        that work has shipped, and more of it is a new ticket; nor on a sprint that is not running, like any move.

        `force`, because this goes backwards: the gates in front of each check were passed on the way to accepting it."""
        from apps.github.models import PullRequest, PullRequestStatus
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        if task.status != TaskStatus.DONE:
            raise TaskMutationError('This ticket is not accepted, so there is nothing to reopen.')
        pr = PullRequest.latest_for(task)
        if pr is not None and pr.status == PullRequestStatus.MERGED:
            raise TaskMutationError('Its pull request is merged, so the work has shipped. Write a new ticket for more.')
        if not task.sprint.takes_work:
            raise TaskMutationError('This ticket is on a sprint that is not running, so it cannot be reopened.')
        return self.set_task_status(actor=actor, task=task, status=TaskStageRouter().reopened(task), force=True)

    def trigger_pr_review(
        self,
        *,
        actor: ActorContext,
        task: Task,
    ) -> None:
        """Someone asked for the reviewer to read the task's pull request: the way a review starts, as moving the task
        to In review does not. (Commits pushed after an approval are reviewed again by themselves: `ReviewFreshness`.)
        A task not yet handed over moves to In review (Test on Flow) first, through the same gates as any move there; one already
        in review or further on stays where it is. Refusals (no branch, no PR, closed PR, empty diff) post the
        reviewer's comment and raise `InReviewGateError`; a plan without code review, the 402, before any of them."""
        from apps.sprints.services.tasks.stage_routes.stage_routes import StageRoutes

        route = StageRoutes.of(task)
        if task.status in route.BEFORE_REVIEW:
            self.set_task_status(actor=actor, task=task, status=route.REVIEWING, holds=True)
            if route.REVIEWS_ON_ENTRY:
                return
        else:
            ReviewEntryGate.check(task)
        self._dispatch_pr_review(task=task)

    @staticmethod
    def _dispatch_pr_review(*, task: Task) -> None:
        """Queue the review on commit — the worker would otherwise
        read a row this transaction has not written yet.

        Lazy-import so `apps.sprints` stays free of a module-level dep
        on `apps.github`."""
        from apps.github.services.code_review import ReviewDispatch

        ReviewDispatch.review(task, on_commit=True)
