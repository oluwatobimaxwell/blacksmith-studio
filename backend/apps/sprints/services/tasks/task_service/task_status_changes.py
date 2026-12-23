"""`TaskStatusChanges` — moving a ticket through its statuses, the gates in front of each, and the reviews a move asks for."""

from __future__ import annotations

from django.db import transaction
from django.utils import timezone

from apps.sprints.models import (
    CLOSED_STATUSES,
    REVIEWING_STATUSES,
    SprintEventAction,
    Task,
    TaskStatus,
)
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.flow.services import FlowEntry
from apps.sprints.services.task_history.task_status_log import TaskStatusLog
from apps.sprints.signals import task_closing

__all__ = ['TaskStatusChanges']


class TaskStatusChanges:
    """Part of `TaskService`: moving a ticket through its statuses, the gates in front of each, and the reviews a move asks for."""

    @transaction.atomic
    def set_task_status(
        self,
        *,
        actor: ActorContext,
        task: Task,
        status: str,
        force: bool = False,
        completion_note: str = '',
    ) -> Task:
        """Move a task through the small status machine. By policy
        any engineer can flip any task — accountability sits in the
        audit log, not in access control. `force=True` bypasses the
        "sprint must be active" guard AND the review gates; reserved
        for admin / carry-over. Two transitions clear that guard
        without it and keep every gate: cancelling, and the last step
        out of a walkthrough.

        `completion_note` is consumed by the `DONE` gate when the task
        has no linked PR — it's the user's written explanation of what
        they did to complete the work, persisted on the row.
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
        # On Flow: whether the stage it enters takes it, and has room.
        FlowEntry().check(task, status, force=force)
        # A blueprint project opens a developer's tasks one at a time.
        # Only leaving To do for work is held: cancelling or redrafting
        # a locked task stays possible, and `force` is staff's way past.
        if not force and status not in (TaskStatus.CANCELLED, TaskStatus.DRAFT):
            self.require_open(task)
        # Cancelling is exempt from the active-sprint guard: setting
        # work down is cleanup, and it has to stay possible on a
        # planned or completed sprint. Un-cancelling back into the
        # workflow is an ordinary transition and is not exempt.
        cancelling = status == TaskStatus.CANCELLED
        # So is the last step out of a walkthrough. That ticket is
        # mid-transition: its review passed while the sprint was live,
        # and the only move left is the one the conversation ends in.
        # The guard exists to stop work being shuffled around a sprint
        # that has finished, and this is not shuffling — the expiry
        # sweep already forces exactly this move when nobody answers,
        # so refusing it to the person who did answer would hold a
        # ticket that the same rules release for silence. Every gate
        # in front of `done` still runs.
        finishing_walkthrough = task.status == TaskStatus.WALKTHROUGH and status == TaskStatus.DONE
        if not force and not cancelling and not finishing_walkthrough and not task.sprint.takes_work:
            raise TaskMutationError(
                'This ticket is on a sprint that is not running, so it '
                f'cannot be moved to {status.replace("_", " ")}. Move '
                'it to the running sprint first.',
            )

        if status in REVIEWING_STATUSES and not force:
            # Lazy import: apps.sprints should not take a hard
            # module-import dep on apps.github (the github app already
            # imports from sprints in the other direction). The gate
            # raises `InReviewGateError(TaskMutationError)` and posts
            # a Lars TaskComment explaining what's missing — the view
            # layer's existing TaskMutationError handler maps it to
            # 400 without changes.
            from apps.github.services.code_review import InReviewGate, ReviewPlan

            # Before the gate: a plan without code review has nobody to
            # hand the ticket to, which the 402 says.
            ReviewPlan.require(task)
            InReviewGate().check(task)

        if not force:
            from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

            # Into QA or design review only once the checks before them are passed.
            stage_refusal = TaskStageRouter().refusal_to_enter(task, status)
            if stage_refusal:
                raise TaskMutationError(stage_refusal)

        note = (completion_note or '').strip()
        merge_warning: str | None = None
        if status == TaskStatus.DONE and not force:
            from apps.github.services.code_review import CiGate, DoneGate

            task_closing.send(sender=Task, task=task)
            # With QA on, the test cases stand between the ticket and Done
            # however it gets there: the board, the API.
            from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

            qa_refusal = QaChecklistService().refusal_to_accept(task)
            if qa_refusal:
                raise TaskMutationError(qa_refusal)
            from apps.sprints.services.checks.design_review_service import DesignReviewService

            design_refusal = DesignReviewService().refusal_to_accept(task)
            if design_refusal:
                raise TaskMutationError(design_refusal)
            # However it is closed (the studio, the board, the API), not on failing or unfinished CI.
            CiGate.check(task)
            DoneGate().check(task, completion_note=note)
            merge_warning = self._open_pr_warning(task=task)

        previous = task.status
        task.status = status
        updates = ['status']
        if status in CLOSED_STATUSES and task.expedite:
            # Urgency ends when the work does: a ticket restored or reopened later comes back as ordinary work.
            task.expedite = False
            updates.append('expedite')
        if status == TaskStatus.DONE:
            task.completed_at = timezone.now()
            updates.append('completed_at')
            if note and not task.github_pr_number:
                # Stamp the user's note on the row — the no-PR
                # completion path's audit trail lives here.
                task.completion_note = note
                updates.append('completion_note')
        elif previous == TaskStatus.DONE:
            # Walking back out of done; clear the stamp.
            task.completed_at = None
            updates.append('completed_at')

        task.save(update_fields=[*updates, 'updated_at'])
        TaskStatusLog().record(task, from_status=previous)
        record_event(
            sprint=task.sprint,
            task=task,
            action=SprintEventAction.TASK_STATUS_CHANGED,
            actor=actor,
            payload={'from': previous, 'to': status},
        )
        self._notify_promoted_from_draft(
            task=task,
            actor=actor,
            previous_status=previous,
        )
        if closing_merged:
            MergedPrDone.note(task, user=actor.user)

        # Carried out on the instance because `_open_pr_warning` has
        # to run *inside* the transition — it gates as well as warns
        # (`ClosablePrGate`) — so the reminder is a by-product with
        # nowhere else to go. Read by the walkthrough-close tool,
        # which speaks it aloud. Not persisted and not on the wire:
        # the ticket already shows an unmerged PR of its own accord,
        # derived from `pull_request_status`.
        if merge_warning:
            task.merge_warning = merge_warning
        return task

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
        from apps.github.services.code_review import InReviewGate, ReviewPlan
        from apps.sprints.services.tasks.stage_routes.stage_routes import StageRoutes

        route = StageRoutes.of(task)
        if task.status in route.BEFORE_REVIEW:
            self.set_task_status(actor=actor, task=task, status=route.REVIEWING)
        else:
            ReviewPlan.require(task)
            InReviewGate().check(task)
        self._dispatch_pr_review(task=task)

    @staticmethod
    def _open_pr_warning(*, task: Task) -> str | None:
        """When a `DONE` transition lands on a task with a linked PR
        that still needs merging, return a warning that it is not
        merged yet. Accepting never merges by itself: merging is its own
        step after, by the person (the merge button, which acts with
        their GitHub account) or the teammate they ask, by
        `MergeReadiness`.

        Silent no-op when the local `PullRequest.status` says the PR
        is already `merged` (webhook got there first, or the user
        merged it themselves). `draft` / `closed` PRs still refuse the
        transition, via `ClosablePrGate` — those are workflow gaps
        ("the work isn't actually done"), not merge-friction cases.
        The refusal lives there rather than here because walkthrough
        entry has to make the same check, earlier. Read-only against
        the local DB; no GitHub API call."""
        if not task.github_pr_number:
            return None

        from apps.github.models.pull_request import PullRequestStatus
        from apps.github.services.code_review import ClosablePrGate

        pr = task.linked_pull_request()
        if pr is None:
            return None
        if pr.status == PullRequestStatus.MERGED:
            return None

        ClosablePrGate.check(task, pr=pr)

        return f'Task moved to done. Merge PR #{task.github_pr_number} on GitHub to publish the change.'

    @staticmethod
    def _dispatch_pr_review(*, task: Task) -> None:
        """Queue the review on commit — the worker would otherwise
        read a row this transaction has not written yet.

        Lazy-import so `apps.sprints` stays free of a module-level dep
        on `apps.github`."""
        from apps.github.services.code_review import ReviewDispatch

        ReviewDispatch.review(task, on_commit=True)
