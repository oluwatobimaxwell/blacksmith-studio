"""Sprint lifecycle facade.

Same shape as `apps.teammates.services.plan_service.PlanService`: every
public method takes an `ActorContext` so authorisation and audit are
never implicit. Mutations are `@transaction.atomic` and write a
`SprintEvent` row in the same transaction.

Business rules enforced here (rather than at the DB layer, where they
can't carry context):

  - A project may have any number of active sprints at once; starting
    or reopening one never waits on another.
  - `update_sprint` rejects on `completed` / `archived` — those rows
    are read-only.
  - Lifecycle stamps (`started_at`, `completed_at`, `archived_at`)
    are written here, never accepted from the caller.
"""

from __future__ import annotations

from apps.sprints.services.sprint.sprint_service.sprint_creation import SprintCreation
from apps.sprints.services.sprint.sprint_service.sprint_details import SprintDetails
from apps.sprints.services.sprint.sprint_service.sprint_follow_ups import SprintFollowUps
from apps.sprints.services.sprint.sprint_service.sprint_lifecycle import SprintLifecycle
from apps.sprints.services.sprint.sprint_service.sprint_membership import SprintMembership
from apps.sprints.services.sprint.sprint_service.sprint_reads import SprintReads

__all__ = ['SprintService']


class SprintService(
    SprintReads, SprintCreation, SprintLifecycle, SprintFollowUps, SprintDetails, SprintMembership,
):
    """Every write to a sprint, one concern per mixin: see each for its rules."""
