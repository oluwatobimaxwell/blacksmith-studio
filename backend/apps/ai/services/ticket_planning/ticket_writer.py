from __future__ import annotations

from apps.ai.services.ticket_planning.plan_run import PlanRun
from apps.sprints.models import Sprint, Task
from apps.sprints.services import ActorContext

__all__ = ['TicketWriter']


class TicketWriter:
    def __init__(self, run: PlanRun | None = None) -> None:
        self._run = run or PlanRun()

    def write(self, *, actor: ActorContext, sprint: Sprint, ask: str, context: str = '', on_phase=None) -> Task:
        """One ticket for something somebody asked for, written from the
        checkout beside the tickets already on the sprint."""
        written = self._run.run(
            actor, sprint,
            lambda dev, shared: dev.write_ticket(ask=ask, context=context, brief=sprint.brief, **shared),
            on_phase=on_phase,
        )
        return written[0]
