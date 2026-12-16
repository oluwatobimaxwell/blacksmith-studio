"""`TaskNotifications` — telling people about a ticket: its new owner, and its drafts promoted to the board."""

from __future__ import annotations

import logging

from apps.sprints.models import (
    BOARD_STATUSES,
    Task,
    TaskStatus,
)
from apps.sprints.services.actor import ActorContext

logger = logging.getLogger(__name__)

__all__ = ['TaskNotifications']


class TaskNotifications:
    """Part of `TaskService`: telling people about a ticket: its new owner, and its drafts promoted to the board."""

    @staticmethod
    def _notify_task_assigned(
        *,
        task: Task,
        actor: ActorContext,
        previous_user_id: str | None,
    ) -> None:
        """Fire `TASK_ASSIGNED` at the human who just got a task on
        their plate. Skips when:

          * The new assignee is an agent (`assignee_agent_slug` set),
            or nobody (unassign) — no human recipient.
          * The new assignee is the same person who was already on the
            task — a no-op reassign shouldn't spam their inbox.
          * The actor is assigning to themselves — no point pinging
            someone about a task they just picked up.

        Wrapped in a broad try/except so a notifications outage cannot
        break the assignment write — the audit-log row is already
        committed by the caller by this point."""
        new_user_id = task.assignee_user_id
        if not new_user_id:
            return
        # Same-person reassign (usually via a normalising rewrite
        # from the API — `PATCH` with the current value).
        if previous_user_id and str(new_user_id) == str(previous_user_id):
            return
        actor_user_id = getattr(actor.user, 'pk', None)
        if actor_user_id and actor_user_id == new_user_id:
            return
        try:
            from apps.notifications.enums import NotificationEvent
            from apps.notifications.services import NotificationService
            from apps.notifications.utils import project_notification_context
            from apps.users.models import CustomUser
        except Exception:  # noqa: BLE001 — optional dependency at boot
            return
        try:
            assignee = CustomUser.objects.filter(pk=new_user_id).first()
            if assignee is None:
                return
            NotificationService().notify(
                user=assignee,
                event=NotificationEvent.TASK_ASSIGNED,
                context=project_notification_context(
                    task.sprint.project,
                    task_id=str(task.pk),
                    sprint_id=str(task.sprint_id),
                    assigned_by=TaskNotifications._actor_display_name(actor),
                ),
            )
        except Exception:  # noqa: BLE001 — never crash the write path
            logger.exception(
                'TASK_ASSIGNED dispatch failed for task=%s user=%s',
                task.pk, new_user_id,
            )

    def _notify_promoted_from_draft(
        self, *, task: Task, actor: ActorContext, previous_status: str,
    ) -> None:
        """Announce a drafted task the first time it becomes real work.

        `bulk_create_drafts` writes the assignee straight onto the row,
        so a task the planner hands to a teammate would otherwise reach
        the board having never told them. Draft time is the wrong
        moment — a draft is a proposal that may still be rewritten —
        so the trigger is the crossing onto the board, whichever route
        takes it there: an explicit status change, or a
        restore. `BOARD_STATUSES` is already the codebase's answer to
        "is this visible work", so it decides here too rather than this
        hardcoding one transition and missing the other two.

        Announcing is safe to attempt more than once: the receipt's
        `(user, event_kind, subject_id)` uniqueness means a recipient
        hears about a given task at most once, ever.
        """
        if previous_status != TaskStatus.DRAFT:
            return
        if task.status not in BOARD_STATUSES:
            return
        self._notify_task_assigned(
            task=task, actor=actor, previous_user_id=None,
        )

    @staticmethod
    def _actor_display_name(actor: ActorContext) -> str:
        """Human-readable name for the actor stamping an assignment —
        used in the task-assigned email's greeting. Agent tool calls
        surface the agent slug (capitalised) so the recipient sees the
        persona that put the ticket in their queue; direct HTTP calls
        (owner / EM using the FE) surface the actor's first name."""
        agent = (actor.agent_slug or '').strip()
        if agent:
            return agent.capitalize()
        first = (getattr(actor.user, 'first_name', '') or '').strip()
        return first or 'A teammate'
