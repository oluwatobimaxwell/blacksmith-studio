"""`TaskDraftSpec` — one draft ticket as a planning agent outlines it."""

from __future__ import annotations

from dataclasses import dataclass

from apps.sprints.models import (
    TaskDomain,
    TaskPriority,
)

__all__ = ['TaskDraftSpec']


@dataclass(frozen=True)
class TaskDraftSpec:
    """Outline of one draft task as produced by a planning agent.

    The fields are minimal. Through `bulk_create_drafts` the planner
    commits to a title plus a one-liner and the async enricher writes
    the brief; through `bulk_create_tasks` `short_description` *is*
    the brief, arriving finished. `domain` is the planner's
    authoritative pick of the PM lens (frontend / backend / etc.)
    that the enricher will write in; it's persisted on `Task.domain`
    at draft creation so the enricher never has to re-derive it
    from title keywords. `secondary_domains` captures cross-cutting
    tasks ("add observability" → backend + devops + qa) — the
    primary `domain` still drives the enricher voice; secondaries
    surface on the card and inform the brief."""

    title: str
    short_description: str = ''
    priority: str = TaskPriority.MEDIUM
    assignee_user_id: int | None = None
    assignee_agent_slug: str = ''
    domain: str = TaskDomain.GENERIC
    secondary_domains: tuple[str, ...] = ()
    # Apprentice-note ids this task was drafted to address. Promoted
    # notes are linked + advanced to `in_task` inside the same atomic
    # transaction as the task row itself.
    motivated_by_note_ids: tuple[str, ...] = ()
