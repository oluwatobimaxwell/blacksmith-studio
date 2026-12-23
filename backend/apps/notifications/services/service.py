"""`NotificationService` — backwards-compatible facade over
`NotificationDispatcher`.

This shape — `NotificationService().notify(user=…, event=…,
context=…)` — is what every existing call site uses (sprint
planning, sprint kickoff, sprint task drafting, next-sprint
planning). Keeping it lets us light up delivery without changing
those callers.

New code should prefer `NotificationDispatcher` directly so the
dedupe `subject_id` is explicit. The facade derives it from the
context (sprint_id, project_id, etc.) as a best-effort.
"""

from __future__ import annotations

import logging
from typing import Any, Mapping

from django.db import DatabaseError

from apps.users.models import CustomUser

from apps.notifications.enums import NotificationEvent
from apps.notifications.services.dispatcher import NotificationDispatcher

logger = logging.getLogger(__name__)


class NotificationService:
    def notify(
        self,
        *,
        user: CustomUser,
        event: NotificationEvent,
        context: Mapping[str, Any] | None = None,
        subject_id: str = '',
    ) -> None:
        """`subject_id` names what the notice is about when no single id in
        the context does; one notice per user, event and subject is sent."""
        ctx: dict[str, Any] = dict(context or {})
        NotificationDispatcher().dispatch(
            user=user, event=event, subject_id=subject_id or _derive_subject_id(ctx), context=ctx,
        )

    def notify_project_members(
        self,
        *,
        project,
        event: NotificationEvent,
        context: Mapping[str, Any] | None = None,
        exclude_user: CustomUser | None = None,
        subject_id: str = '',
    ) -> None:
        """Fan a shared-project event out to every active member.

        `subject_id` names what the notice is about when no id in the
        context does, as `notify` takes it.

        Used for events about the shared workspace (sprint lifecycle,
        plan ready, doc published, kickoff) so an
        assigned member — not just the owner — is notified. The
        dispatcher dedupes per `(user, event, subject_id)`, so each
        member receives exactly one. Personal events (meeting
        reminders, performance results, call summaries) must keep
        using `notify()` directly.

        `exclude_user` skips one recipient — pass the actor when the
        person who triggered the event shouldn't be pinged about it.

        The project's `project_id` + `workspace_id` are auto-merged
        into the context so URL builders can always prefix routes with
        the workspace segment. Callers pass event-specific fields
        (sprint_id, doc_id, ...); the shared shape is enforced here.
        """
        from apps.projects.models import ProjectMembership

        from apps.notifications.utils import project_notification_context

        merged_context = project_notification_context(project, **dict(context or {}))
        recipient_ids = (
            ProjectMembership.objects.active()
            .filter(project=project)
            .values_list('user_id', flat=True)
        )
        exclude_id = exclude_user.pk if exclude_user is not None else None
        users = CustomUser.objects.filter(
            pk__in=[uid for uid in recipient_ids if uid != exclude_id],
        )
        for user in users:
            # One bad recipient (broken template state, delivery error)
            # must not starve the rest of the fan-out — but a database
            # error must propagate: callers fan out inside their own
            # `transaction.atomic`, and a swallowed DB error would leave
            # the connection needs-rollback and silently roll their
            # mutation back while the request reports success.
            try:
                self.notify(user=user, event=event, context=merged_context, subject_id=subject_id)
            except DatabaseError:
                raise
            except Exception:
                logger.exception(
                    'notification fan-out failed for user %s event %s',
                    user.pk, event,
                )


def _derive_subject_id(context: dict[str, Any]) -> str:
    """Pick the field in `context` that naturally identifies the
    notification's subject for dedupe — most-specific id wins so two
    distinct objects don't dedupe to a shared parent (e.g. two
    different docs in the same project must NOT both collapse to
    `project_id`). Callers that need a composite (date bucket,
    debounce window) should set `subject_id` themselves via the
    dispatcher."""
    # Order matters: granular ids first, broad parents last.
    for key in (
        'result_id',
        # A challenge entry is one per (challenge, user), so it is the
        # narrowest handle a challenge notification has — and it is
        # what keeps a sweep that runs hourly from nudging somebody
        # about the same gate twice.
        'participant_id',
        'snapshot_id',
        'document_id',
        'message_id',
        'application_id',
        'call_id',
        'task_id',
        'sprint_id',
        'invoice_id',
        'subscription_id',
        'challenge_id',
        'project_id',
        # Legacy alias kept for back-compat with any older callers.
        'doc_id',
    ):
        value = context.get(key)
        if value:
            return str(value)
    return ''
