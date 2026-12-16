"""Pick the default assignee for a drafted task when nobody is named.

On a solo project the one apprentice owns everything (unchanged). On a
shared project we distribute by fit: a task's `domain` maps to the
members whose `specialization` matches, and among those we hand it to
whoever is carrying the fewest tasks this sprint. No matching member →
left unassigned for a human to claim, rather than dumped on the planner.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.projects.models import Project, ProjectMembership
    from apps.sprints.models import Sprint
    from apps.users.models import CustomUser

# Task domain → member specializations that fit it, best match first.
# A domain with no dev-specialization signal (`generic`) maps to nothing
# and is left for a human to place.
_DOMAIN_FIT: dict[str, tuple[str, ...]] = {
    'frontend': ('frontend', 'fullstack'),
    'backend': ('backend', 'fullstack', 'database'),
    'design': ('frontend', 'fullstack'),
    'devops': ('infrastructure', 'fullstack'),
    'security': ('backend', 'infrastructure', 'fullstack'),
    'qa': ('backend', 'fullstack'),
    'generic': (),
}


class SprintPlanningAssigner:
    def default_assignee_for(
        self,
        *,
        project: 'Project',
        domain: str,
        acting_user: 'CustomUser',
        sprint: 'Sprint | None' = None,
    ) -> int | None:
        """Best-fit member id for a task of `domain`, or None to leave
        it unassigned. Solo projects fall back to the apprentice."""
        members = self._active_members(project)
        if len(members) <= 1:
            return acting_user.id
        prefs = _DOMAIN_FIT.get((domain or '').strip().lower(), ())
        if not prefs:
            return None
        ranked = []
        for m in members:
            spec = (m.specialization or project.specialization or '').lower()
            if spec in prefs:
                ranked.append(
                    (prefs.index(spec), self._load(m, sprint), m.created_at, m)
                )
        if not ranked:
            return None
        ranked.sort(key=lambda t: (t[0], t[1], t[2]))
        return ranked[0][3].user_id

    @staticmethod
    def _active_members(project: 'Project') -> list['ProjectMembership']:
        return list(
            project.memberships.filter(removed_at__isnull=True)
            .select_related('user')
        )

    @staticmethod
    def _load(membership: 'ProjectMembership', sprint: 'Sprint | None') -> int:
        if sprint is None:
            return 0
        from apps.sprints.models import Task, TaskStatus

        return Task.objects.filter(
            sprint=sprint,
            assignee_user_id=membership.user_id,
        ).exclude(status=TaskStatus.CANCELLED).count()
