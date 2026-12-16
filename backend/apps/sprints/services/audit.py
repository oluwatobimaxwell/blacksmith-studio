"""Audit write helper — used by `sprint_service` and `task_service` to
append a `SprintEvent` row inside the same transaction as every
mutation. Once the transaction commits, `SprintLive` sends the project's
tabs everything the change touched, so none of it is seen before it is
in the database.
"""

from __future__ import annotations

from typing import Any

from django.db import transaction

from apps.sprints.models import Sprint, SprintEvent, SprintEventAction, Task
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.live import SprintLive


def record_event(
    *,
    sprint: Sprint,
    action: SprintEventAction,
    actor: ActorContext,
    task: Task | None = None,
    payload: dict[str, Any] | None = None,
) -> SprintEvent:
    """Write a `SprintEvent` capturing a single mutation, then queue
    a realtime broadcast for after the surrounding transaction
    commits.

    Always called from inside the service's `@transaction.atomic`
    block, so partial writes are impossible.
    """
    event = SprintEvent.objects.create(
        sprint=sprint,
        task=task,
        action=action,
        actor_user=actor.user,
        actor_agent_slug=actor.agent_slug,
        source_conversation_id=actor.source_conversation_id,
        source_call_id=actor.source_call_id,
        payload=payload or {},
    )
    # Board work is the commonest thing a member does that leaves no
    # other trace, and every bit of it comes through here.
    #
    # A slug means an agent made the move. The user beside it is whose
    # project it is, not somebody who turned up — the planner drafting
    # tickets overnight would otherwise mark them at work. When they
    # asked for it themselves, the message they typed is the stamp.
    if actor.user is not None and not actor.agent_slug:
        from apps.organizations.services import MemberActivityStamp

        MemberActivityStamp().record(
            user=actor.user,
            project=sprint.project,
            at=event.created_at,
        )
    transaction.on_commit(lambda: SprintLive().recorded(event.pk))
    return event
