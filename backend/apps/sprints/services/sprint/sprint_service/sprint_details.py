"""`SprintDetails` — changing what a sprint says: its fields, focus, brief and EM note."""

from __future__ import annotations

from datetime import date
from typing import Any

from django.db import transaction
from django.utils import timezone

from apps.sprints.models import (
    Sprint,
    SprintEventAction,
    SprintStatus,
)
from apps.sprints.services.actor import ActorContext, HumanActorRejected
from apps.sprints.services.audit import record_event
from apps.sprints.services.exceptions import (
    SprintTransitionError,
)

__all__ = ['SprintDetails']


class SprintDetails:
    """Part of `SprintService`: changing what a sprint says: its fields, focus, brief and EM note."""

    @transaction.atomic
    def update_sprint(
        self,
        *,
        actor: ActorContext,
        sprint: Sprint,
        name: str | None = None,
        goal: str | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> Sprint:
        """Edit a draft, planned or active sprint. Completed and archived
        sprints are read-only here — the audit log is the record of what
        was, and we don't rewrite history."""
        self._require_sprint(sprint)
        if sprint.status not in (SprintStatus.DRAFT, SprintStatus.PLANNED, SprintStatus.ACTIVE):
            raise SprintTransitionError(
                f'Cannot update sprint in status {sprint.status}.',
            )
        return self.change_fields(
            actor=actor, sprint=sprint, name=name, goal=goal, start_date=start_date, end_date=end_date,
        )

    @transaction.atomic
    def change_fields(
        self,
        *,
        actor: ActorContext,
        sprint: Sprint,
        name: str | None = None,
        goal: str | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> Sprint:
        """Write whichever fields are given and record what changed. No rule
        about which sprints may change: the caller owns that. The studio
        lets whoever manages the project's sprints change one at any point
        in its life; `update_sprint` keeps closed sprints fixed."""
        changes: dict[str, Any] = {}
        updates: list[str] = []
        if name is not None and name != sprint.name:
            changes['name'] = {'from': sprint.name, 'to': name}
            sprint.name = name
            updates.append('name')
        if goal is not None and goal != sprint.goal:
            changes['goal'] = {'from': sprint.goal, 'to': goal}
            sprint.goal = goal
            updates.append('goal')
        if start_date is not None and start_date != sprint.start_date:
            changes['start_date'] = {
                'from': sprint.start_date.isoformat(), 'to': start_date.isoformat(),
            }
            sprint.start_date = start_date
            updates.append('start_date')
        if end_date is not None and end_date != sprint.end_date:
            changes['end_date'] = {
                'from': sprint.end_date.isoformat(), 'to': end_date.isoformat(),
            }
            sprint.end_date = end_date
            updates.append('end_date')

        if not updates:
            return sprint

        sprint.save(update_fields=[*updates, 'updated_at'])
        record_event(
            sprint=sprint,
            action=SprintEventAction.SPRINT_UPDATED,
            actor=actor,
            payload=changes,
        )
        return sprint

    @transaction.atomic
    def set_focus_competency(
        self,
        *,
        actor: ActorContext,
        sprint: Sprint,
        competency_slug: str,
    ) -> Sprint:
        """Nominate one rubric competency as the sprint's growth focus.
        Agent-only. Pass an empty slug to clear."""
        if not actor.agent_slug:
            raise HumanActorRejected(
                'Sprint focus must be set by an agent.',
            )

        previous = sprint.focus_competency_slug
        if competency_slug == previous:
            return sprint

        sprint.focus_competency_slug = competency_slug
        sprint.focus_set_by_agent = actor.agent_slug
        sprint.focus_set_at = timezone.now()
        sprint.save(update_fields=[
            'focus_competency_slug',
            'focus_set_by_agent',
            'focus_set_at',
            'updated_at',
        ])
        record_event(
            sprint=sprint,
            action=SprintEventAction.FOCUS_SET,
            actor=actor,
            payload={'from': previous, 'to': competency_slug},
        )
        return sprint

    @transaction.atomic
    def set_brief(
        self,
        *,
        actor: ActorContext,
        sprint: Sprint,
        brief: str,
    ) -> Sprint:
        """Stamp the long-form sprint brief — the requirements doc
        every ticket on the sprint points at. Planning writes it when a
        sprint is opened; an agent rewrites it when asked. Agent-only.

        Overwrites in place. Idempotent on no-change (re-stamp with the
        same text writes nothing and emits no event). Allowed on any
        sprint status — the EM can revise the brief mid-cycle, or stamp
        a retrospective on a completed sprint."""
        if not actor.agent_slug:
            raise HumanActorRejected(
                'Sprint briefs must be stamped by an agent.',
            )

        previous = sprint.brief
        if brief == previous:
            return sprint

        sprint.brief = brief
        sprint.brief_set_by_agent = actor.agent_slug
        sprint.brief_set_at = timezone.now()
        sprint.save(update_fields=[
            'brief',
            'brief_set_by_agent',
            'brief_set_at',
            'updated_at',
        ])
        record_event(
            sprint=sprint,
            action=SprintEventAction.BRIEF_SET,
            actor=actor,
            payload={
                'previous_length': len(previous),
                'length': len(brief),
            },
        )
        return sprint

    @transaction.atomic
    def set_em_note(
        self,
        *,
        actor: ActorContext,
        sprint: Sprint,
        note: str,
    ) -> Sprint:
        """Stamp the EM commentary card on a sprint. Agent-only.

        Overwrites whatever was there. Idempotent on no-change (a
        re-stamp with the same text writes nothing and emits no
        event). Allowed on any sprint status — the EM can drop a
        retrospective note on a completed sprint."""
        if not actor.agent_slug:
            raise HumanActorRejected(
                'EM notes must be stamped by an agent.',
            )

        previous = sprint.em_note
        if note == previous:
            return sprint

        sprint.em_note = note
        sprint.em_note_set_by_agent = actor.agent_slug
        sprint.em_note_set_at = timezone.now()
        sprint.save(update_fields=[
            'em_note',
            'em_note_set_by_agent',
            'em_note_set_at',
            'updated_at',
        ])
        record_event(
            sprint=sprint,
            action=SprintEventAction.EM_NOTE_SET,
            actor=actor,
            payload={'from': previous, 'to': note},
        )
        return sprint
