"""`SprintLifecycle` — moving a sprint through its life: starting, completing, archiving, reopening and deleting it."""

from __future__ import annotations

from django.db import transaction
from django.utils import timezone

from apps.sprints.models import (
    Sprint,
    SprintEventAction,
    SprintStatus,
    Task,
)
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.exceptions import (
    SprintTransitionError,
)
from apps.sprints.signals import sprint_completed, sprint_started

__all__ = ['SprintLifecycle']


class SprintLifecycle:
    """Part of `SprintService`: moving a sprint through its life: starting, completing, archiving, reopening and deleting it."""

    # Sprint statuses where hard delete is allowed. Active and
    # completed sprints have audit-worthy history (kickoff transcript,
    # task transitions, performance signals) — archive them first to
    # retire without losing the trail. Planned has no committed work
    # yet; archived is already retired so true cleanup is safe.
    DELETABLE_STATUSES: tuple[str, ...] = (
        SprintStatus.PLANNED, SprintStatus.ARCHIVED,
    )

    @transaction.atomic
    def start_sprint(self, *, actor: ActorContext, sprint: Sprint, follow_road: bool = True) -> Sprint:
        """`planned → active`. On a blueprint project a sprint the road has
        not reached is refused, unless `follow_road` is off for the road map
        opening its own first sprint."""
        self._require_sprint(sprint)
        if sprint.status == SprintStatus.ACTIVE:
            return sprint  # idempotent no-op
        if sprint.status != SprintStatus.PLANNED:
            raise SprintTransitionError(
                f'Cannot start sprint in status {sprint.status}; must be planned.',
            )
        if sprint.awaiting_acceptance:
            # Here rather than at each caller, because there are three —
            # the button, the agent tool and the 07:00 sweep — and a
            # proposal nobody has agreed to has no tickets to start on.
            raise SprintTransitionError(
                f'Sprint {sprint.number} is waiting to be accepted; '
                'it cannot start until it is.',
            )
        if follow_road and sprint.is_locked:
            from apps.sprints.services.journey import BlueprintJourney

            # Only a blueprint project's sprints lock, so the road is there.
            waiting = BlueprintJourney(sprint.project).waiting_on()
            raise SprintTransitionError(f'Sprint {sprint.number} opens once {waiting}.')

        sprint.status = SprintStatus.ACTIVE
        sprint.started_at = timezone.now()
        sprint.save(update_fields=['status', 'started_at', 'updated_at'])
        sprint_started.send(sender=Sprint, sprint=sprint)

        record_event(
            sprint=sprint,
            action=SprintEventAction.SPRINT_STARTED,
            actor=actor,
            payload={'started_at': sprint.started_at.isoformat()},
        )
        return sprint

    @transaction.atomic
    def complete_sprint(
        self, *, actor: ActorContext, sprint: Sprint, notify: bool = True,
    ) -> tuple[Sprint, list[Task]]:
        """`active → completed`. Returns `(sprint, open_tasks)` so the
        caller (HTTP or agent tool) can offer to carry the still-open
        tasks over to the next planned sprint. `notify=False` for a
        caller that sends its own notice, as a move to Flow does."""
        self._require_sprint(sprint)
        if sprint.status == SprintStatus.COMPLETED:
            return sprint, []
        if sprint.status != SprintStatus.ACTIVE:
            raise SprintTransitionError(
                f'Cannot complete sprint in status {sprint.status}; must be active.',
            )

        open_tasks = self.open_tasks_for(sprint)
        sprint.stamp_completed()
        sprint.status = SprintStatus.COMPLETED
        sprint.save(update_fields=['status', 'completed_at', 'updated_at'])
        record_event(
            sprint=sprint,
            action=SprintEventAction.SPRINT_COMPLETED,
            actor=actor,
            payload={
                'completed_at': sprint.completed_at.isoformat(),
                'open_task_ids': [str(t.id) for t in open_tasks],
            },
        )
        if notify:
            self._notify_sprint_completed(sprint)
        sprint_completed.send(sender=Sprint, sprint=sprint)
        return sprint, open_tasks

    @transaction.atomic
    def archive_sprint(self, *, actor: ActorContext, sprint: Sprint) -> Sprint:
        """Any status → archived. Reversible via `reopen_sprint`."""
        self._require_sprint(sprint)
        if sprint.status == SprintStatus.ARCHIVED:
            return sprint
        previous = sprint.status
        sprint.status = SprintStatus.ARCHIVED
        sprint.archived_at = timezone.now()
        sprint.save(update_fields=['status', 'archived_at', 'updated_at'])
        record_event(
            sprint=sprint,
            action=SprintEventAction.SPRINT_ARCHIVED,
            actor=actor,
            payload={'from_status': previous},
        )
        return sprint

    @transaction.atomic
    def reopen_sprint(self, *, actor: ActorContext, sprint: Sprint) -> Sprint:
        """`archived → planned` (if it never started) or `archived →
        active` (if it had a `started_at`)."""
        self._require_sprint(sprint)
        if sprint.status != SprintStatus.ARCHIVED:
            raise SprintTransitionError(
                f'Cannot reopen sprint in status {sprint.status}; must be archived.',
            )

        new_status = SprintStatus.ACTIVE if sprint.started_at is not None else SprintStatus.PLANNED

        sprint.status = new_status
        sprint.archived_at = None
        sprint.save(update_fields=['status', 'archived_at', 'updated_at'])
        record_event(
            sprint=sprint,
            action=SprintEventAction.SPRINT_REOPENED,
            actor=actor,
            payload={'to_status': new_status},
        )
        return sprint

    @transaction.atomic
    def resume_sprint(self, *, actor: ActorContext, sprint: Sprint) -> Sprint:
        """`completed → active`, for a project moving back from Flow to the sprint its work came from."""
        self._require_sprint(sprint)
        if sprint.status != SprintStatus.COMPLETED:
            raise SprintTransitionError(f'Cannot resume sprint in status {sprint.status}; must be completed.')
        sprint.status, sprint.completed_at = SprintStatus.ACTIVE, None
        sprint.save(update_fields=['status', 'completed_at', 'updated_at'])
        record_event(
            sprint=sprint,
            action=SprintEventAction.SPRINT_REOPENED,
            actor=actor,
            payload={'to_status': sprint.status},
        )
        return sprint

    @transaction.atomic
    def delete_sprint(self, *, actor: ActorContext, sprint: Sprint) -> None:
        """Hard-delete a sprint and its dependents.

        Allowed from `planned` and `archived` only; `active` and
        `completed` must be archived first (to preserve their history
        without losing the row outright).

        Cascades: tasks, comments, members, events — already configured
        on the FK side. The ceremony Calls (`kickoff_call`, `retro_call`)
        are forward FKs and would otherwise orphan, so we delete them
        explicitly inside the same transaction.

        No `SprintEvent` is recorded because the event row would itself
        cascade-delete with the sprint. The deletion is logged with
        actor context for the operational audit trail."""
        self._require_sprint(sprint)
        if sprint.status not in self.DELETABLE_STATUSES:
            raise SprintTransitionError(
                f"Cannot delete a sprint in status {sprint.status!r}. "
                'Archive it first.',
            )
        # Snapshot the Call ids before we drop the sprint — the FKs
        # are SET_NULL, so accessing them post-delete returns None.
        call_ids = [
            cid for cid in (sprint.kickoff_call_id, sprint.retro_call_id)
            if cid is not None
        ]
        sprint_id = sprint.id
        project_id = sprint.project_id
        prev_status = sprint.status
        sprint.delete()
        if call_ids:
            from apps.ai.models import Call  # cycle-safe
            Call.objects.filter(id__in=call_ids).delete()
        import logging
        logging.getLogger('apps.sprints').info(
            'sprint deleted: id=%s project=%s prev_status=%s '
            'actor_user=%s actor_agent=%s',
            sprint_id, project_id, prev_status,
            getattr(actor.user, 'id', None) if actor.user else None,
            actor.agent_slug or None,
        )
