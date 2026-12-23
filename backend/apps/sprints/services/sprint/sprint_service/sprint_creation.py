"""`SprintCreation` — making a sprint."""

from __future__ import annotations

from datetime import date
from typing import Any

from django.db import transaction
from django.db.models import Max
from django.utils import timezone

from apps.projects.models import Project

from apps.sprints.models import (
    Sprint,
    SprintEventAction,
    SprintMemberRole,
    SprintStatus,
)
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event

__all__ = ['SprintCreation']


class SprintCreation:
    """Part of `SprintService`: making a sprint."""

    @transaction.atomic
    def create_sprint(
        self,
        *,
        actor: ActorContext,
        project: Project,
        name: str | None,
        start_date: date,
        end_date: date,
        awaiting_acceptance: bool,
        code: str = '',
        goal: str = '',
        level: int | None = None,
        members: list[dict[str, Any]] | None = None,
        draft: bool = False,
    ) -> Sprint:
        """Create a `planned` sprint, auto-assigning the next per-project
        `number`. `code` is the short stable handle that prefixes every
        task code (e.g. `TXN` → `TXN-001`) — auto-derived from `name`
        when blank, with collision suffixing scoped per-project.
        `level` snapshots the user's L1→L5 arc level — defaults to the
        project's current level, the EM agent can override for stretch
        sprints. Optional `members` list is `[{user_id?, agent_slug?,
        role?}, …]`. Status is always `planned` on creation — the
        caller transitions via `start_sprint` later.

        `awaiting_acceptance` has no default because every caller has to
        say it: a sprint the planner proposed waits for the owner or a
        manager to accept it (`SprintAcceptanceService`) before its
        tickets are written or it can start; any other is accepted by
        whoever is creating it.

        `name` None names it after its number, `Sprint 4`.

        `draft` opens it in the studio instead: a `draft` sprint the team
        plans before committing it."""
        from apps.sprints.flow.services import FlowMode
        from apps.sprints.services.exceptions import SprintTransitionError
        from apps.sprints.services.work_fence import WorkFence

        # Under the work fence: a switch to Flow that ran first leaves no place for a sprint.
        WorkFence.hold_for(project)
        if FlowMode.applies(project):
            raise SprintTransitionError('This project runs on Flow, which has no sprints.')
        next_number = (Sprint.objects.filter(project=project).aggregate(Max('number'))['number__max'] or 0) + 1
        name = name or f'Sprint {next_number}'
        resolved_level = level if level is not None else project.level
        resolved_code = self._resolve_sprint_code(project, code, name, next_number)

        sprint = Sprint(
            project=project,
            number=next_number,
            code=resolved_code,
            name=name,
            goal=goal,
            level=resolved_level,
            status=SprintStatus.DRAFT if draft else SprintStatus.PLANNED,
            start_date=start_date,
            end_date=end_date,
            created_by_user=actor.user,
            accepted_at=None if awaiting_acceptance else timezone.now(),
            accepted_by=None if awaiting_acceptance else actor.user,
        )
        # full_clean runs the SPRINT_CODE_VALIDATOR so a bad code
        # surfaces as a ValidationError rather than a DB IntegrityError.
        sprint.full_clean(exclude=None)
        sprint.save()
        record_event(
            sprint=sprint,
            action=SprintEventAction.SPRINT_PLANNED,
            actor=actor,
            payload={
                'name': name,
                'code': resolved_code,
                'goal': goal,
                'level': resolved_level,
                'start_date': start_date.isoformat(),
                'end_date': end_date.isoformat(),
                'number': next_number,
            },
        )

        for member in members or []:
            self._add_member_inner(
                sprint=sprint,
                actor=actor,
                user_id=member.get('user_id'),
                agent_slug=member.get('agent_slug', ''),
                role=member.get('role', SprintMemberRole.CONTRIBUTOR),
            )

        return sprint
