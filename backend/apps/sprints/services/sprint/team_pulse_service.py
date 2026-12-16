from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime

from django.db.models import Max, Q

from utils.models import TeamMate

from apps.sprints.models import Sprint, SprintMember, Task, TaskStatus


@dataclass(frozen=True)
class TeamMemberPulse:
    """One row of the live team-pulse panel — who is on the sprint and
    what task is on their plate right now. `current_task` is None when
    the member has no in-progress task; `last_active_at` is None when
    they've never touched a task on this sprint."""
    member: SprintMember
    actor: TeamMate
    current_task: Task | None
    last_active_at: datetime | None


class TeamPulseService:
    @staticmethod
    def get_pulse(sprint: Sprint) -> list[TeamMemberPulse]:
        members = list(
            sprint.members
            .select_related('user')
            .all(),
        )
        pulses = [
            TeamPulseService._compose(member=m, sprint=sprint)
            for m in members
        ]
        return TeamPulseService._order(pulses)

    @staticmethod
    def _compose(
        *, member: SprintMember, sprint: Sprint,
    ) -> TeamMemberPulse:
        assignment_filter = TeamPulseService._assignment_filter(member)
        scoped = Task.objects.filter(sprint=sprint).filter(assignment_filter)

        current_task = (
            scoped
            .filter(status=TaskStatus.IN_PROGRESS)
            .order_by('-updated_at')
            .first()
        )
        last_active_at = (
            scoped.aggregate(latest=Max('updated_at'))['latest']
        )

        actor = TeamMate(user=member.user, agent_slug=member.agent_slug)
        return TeamMemberPulse(
            member=member,
            actor=actor,
            current_task=current_task,
            last_active_at=last_active_at,
        )

    @staticmethod
    def _assignment_filter(member: SprintMember) -> Q:
        if member.user_id is not None:
            return Q(assignee_user_id=member.user_id)
        return Q(assignee_agent_slug=member.agent_slug)

    @staticmethod
    def _order(pulses: list[TeamMemberPulse]) -> list[TeamMemberPulse]:
        """Humans first (the apprentice's own row anchors the panel),
        then agents alphabetically by slug. Stable on insertion order
        within each bucket."""
        humans = [p for p in pulses if p.actor.is_user]
        agents = sorted(
            (p for p in pulses if p.actor.is_agent),
            key=lambda p: p.actor.agent_slug,
        )
        return [*humans, *agents]
