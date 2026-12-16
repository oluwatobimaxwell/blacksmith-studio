"""Whose name an agent's unattended work is written under.

The member who asked, when somebody did; the project owner otherwise.
An overnight plan or an enrichment nobody pressed a button for still
has to be attributable to a person the board can render, and the
owner is the one person every project has.

One place, because it was being re-derived inline per Celery task
with its own fallback order and its own `None` handling.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.ai.team_duties import TeamDuties

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.sprints.services import ActorContext
    from apps.users.models import CustomUser

__all__ = ['agent_actor_for', 'planner_actor']


def planner_actor(user: 'CustomUser') -> 'ActorContext':
    """Whoever plans the sprints, acting for a person."""
    from apps.sprints.services import ActorContext

    return ActorContext(user=user, agent_slug=TeamDuties.planner_slug())


def agent_actor_for(
    project: 'Project',
    *,
    triggered_by_user_id: int | None = None,
) -> 'ActorContext':
    from apps.users.models import CustomUser

    user = (
        CustomUser.objects.filter(pk=triggered_by_user_id).first()
        if triggered_by_user_id is not None else None
    )
    return planner_actor(user or project.user)
