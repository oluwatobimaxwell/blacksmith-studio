"""`TicketAgents` — which agent answers about a ticket, and which one writes it.

By role and not by name, so whichever agents a product registers fill them; a role nobody fills falls to the one agent
there is.
"""

from __future__ import annotations

from apps.ai.agent_registry import agent_registry
from apps.ai.agent_roles import AgentRole
from apps.sprints.models.task import TaskDomain

__all__ = ['TicketAgents']

# The PM lens a ticket is written in → who answers about that work.
# `GENERIC` is absent on purpose: it is the planner's deliberate "no
# specialty" lens, so it should reach the generalist fallback.
_DOMAIN_ROLES: dict[str, str] = {
    TaskDomain.FRONTEND: AgentRole.SENIOR_FE,
    TaskDomain.BACKEND: AgentRole.SENIOR_BE,
    TaskDomain.DESIGN: AgentRole.DESIGNER,
    TaskDomain.DEVOPS: AgentRole.DEVOPS,
    TaskDomain.SECURITY: AgentRole.SECURITY,
    TaskDomain.QA: AgentRole.QA,
}

# The PM lens a ticket is written in → who writes the code.
#
# A third map rather than a reuse of the one above, because "who
# answers about this work" and "who does it" are different questions
# and the difference shows up in both directions. The EM answers about
# anything and implements nothing, so she is the right fallback there
# and the wrong one here. And every domain needs an answer here, where
# the map above deliberately leaves most of them to the fallback: a
# ticket has to be handed to somebody who can write it.
#
# `mobile` and `ml` go to the Tech Lead for the same reason they do in
# the specialization map — nobody on this team is staffed as either,
# and a TL is the technical generalist.
#
# `ai_engineering` is the one that does not follow the specialization
# map, which sends it to the staff engineer. He reviews every pull
# request on the platform, and GitHub refuses a verdict on a change
# its own reviewer opened — so making him the author is the one
# assignment that quietly turns every review of it into a comment.
_IMPLEMENTER_ROLES: dict[str, str] = {
    TaskDomain.FRONTEND: AgentRole.SENIOR_FE,
    TaskDomain.BACKEND: AgentRole.SENIOR_BE,
    TaskDomain.FULLSTACK: AgentRole.TL,
    TaskDomain.DATABASE: AgentRole.SENIOR_DB,
    TaskDomain.ML: AgentRole.TL,
    TaskDomain.MOBILE: AgentRole.TL,
    TaskDomain.AI_ENGINEERING: AgentRole.SENIOR_BE,
    TaskDomain.QA: AgentRole.QA,
    TaskDomain.DESIGN: AgentRole.DESIGNER,
    TaskDomain.DEVOPS: AgentRole.DEVOPS,
    TaskDomain.SECURITY: AgentRole.SECURITY,
    TaskDomain.GENERIC: AgentRole.TL,
}


class TicketAgents:
    def for_domain(self, domain: str | None) -> str:
        """The slug of the teammate who owns a task's `domain`."""
        return agent_registry.slug_for_role(_DOMAIN_ROLES.get(domain or ''))

    def for_task(self, task) -> str:
        """Who answers about this task's work."""
        return self.for_domain(getattr(task, 'domain', None))

    def responder_for_task(self, task) -> str:
        """Who the ticket's quick questions go to: the teammate writing it, who knows it best, or with nobody on it,
        whoever answers about its domain."""
        return getattr(task, 'assignee_agent_slug', '') or self.for_task(task)

    def implementer_for_task(self, task) -> str:
        """Who would write this ticket, read off its domain.

        The default a professional project reaches for when somebody
        puts a teammate on a ticket without naming one. Always answers
        somebody: every domain is mapped, and an unmapped value falls
        through to the Tech Lead rather than to the EM, who does not
        write code.
        """
        role = _IMPLEMENTER_ROLES.get(
            getattr(task, 'domain', None) or '', AgentRole.TL,
        )
        return agent_registry.slug_for_role(role)
