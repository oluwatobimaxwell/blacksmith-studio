"""`TeamBuilder` — the project's people, as the planner needs them.

The translation layer the boundary buys. `services/developer/planning`
owns no models, so somebody has to turn `ProjectMembership` rows into
the four facts a plan is built from, and this is that somebody.

The handle is the member's user id as a string. It has to be something
the plan can name back and the write can resolve, and a user id is
already both — a name is not, because two people called Ada on one
project would collapse into one assignee.
"""

from __future__ import annotations

from apps.ai.framework.prompt_sections import user_first_name
from apps.projects.access import ProjectAccess
from apps.organizations.disciplines import Disciplines
from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    ProjectMode,
)
from services.developer.planning import Member, Team

__all__ = ['TeamBuilder']


class TeamBuilder:
    def build(self, *, project: Project) -> Team:
        return Team(
            members=tuple(
                self._member(row, project)
                for row in self._memberships(project)
                if Disciplines.builds(row, project)
            ),
            is_apprenticeship=project.mode == ProjectMode.APPRENTICESHIP,
        )

    @staticmethod
    def _memberships(project: Project):
        # The same roster every other reader of it takes: somebody
        # removed from the project is not somebody to hand a ticket.
        return (
            ProjectMembership.objects.active()
            .filter(project=project)
            .select_related('user')
            .order_by('created_at')
        )

    @staticmethod
    def _member(row: ProjectMembership, project: Project) -> Member:
        # Membership values when set, the project's otherwise — the rule
        # every prompt already applies, from the one place that owns it.
        archetype, specialization = ProjectAccess.training_identity_of(
            row, project,
        )
        return Member(
            handle=str(row.user_id),
            name=user_first_name(row.user),
            role=specialization,
            level=ProjectAccess.training_level_of(row, project),
            # As its label: the planner reads it, and "Craft Senior"
            # says more than "craft-senior".
            becoming=dict(Archetype.choices).get(archetype, archetype),
        )
