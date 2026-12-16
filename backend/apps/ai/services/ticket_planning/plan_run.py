"""`PlanRun` — read the codebase, get a plan back, and put its tickets on the sprint."""

from __future__ import annotations

import logging
from typing import Any, Callable

from apps.ai.framework.prompt_sections import user_first_name
from apps.ai.prompts.task_brief_template import compose_brief_guidance
from apps.ai.services.ticket_planning.plan_writer import PlanWriter
from apps.ai.services.ticket_planning.planning_refused import PlanningRefused
from apps.ai.services.ticket_planning.team_builder import TeamBuilder
from apps.sprints.models import Sprint, Task
from apps.sprints.services import ActorContext, TaskMutationError, TaskService
from services.developer import PlanPass, ProjectSandboxDev
from services.developer.planning import ExistingTicket

__all__ = ['Ask', 'PlanRun']

logger = logging.getLogger(__name__)

Ask = Callable[[ProjectSandboxDev, dict[str, Any]], PlanPass]


class PlanRun:
    def __init__(self, *, teams: TeamBuilder | None = None, writer: PlanWriter | None = None) -> None:
        self._teams = teams or TeamBuilder()
        self._writer = writer or PlanWriter()

    def run(self, actor: ActorContext, sprint: Sprint, ask: Ask, *, on_phase=None) -> list[Task]:
        """Check, build, run, write, for a sprint or for one ticket. `on_phase` hears how far the reading has got."""
        # Before the agent: a plan refused when it is written is minutes and money thrown away.
        try:
            TaskService.check_can_create_tasks(sprint)
        except TaskMutationError as exc:
            raise PlanningRefused(str(exc)) from exc

        team = self._teams.build(project=sprint.project)
        outcome = ask(ProjectSandboxDev(sprint.project), {
            'ticket_rules': compose_brief_guidance(),
            'team': team,
            'existing': self._existing(sprint),
            'on_phase': on_phase,
        })
        if not outcome.ok:
            raise PlanningRefused(outcome.reason)
        try:
            written = self._writer.write(
                actor=actor, sprint=sprint, plan=outcome.plan,
                assignable={member.handle for member in team.members},
            )
        except Exception:
            # Logged, so a failed write is a retry of the write and not of the run.
            logger.error(
                'planning: plan for sprint=%s could not be written, the plan follows so it is not lost\n%s',
                sprint.id, outcome.plan.model_dump_json(indent=2),
            )
            raise
        logger.info('planning: wrote %d tasks for sprint=%s', len(written), sprint.id)
        return written

    @staticmethod
    def _existing(sprint: Sprint) -> tuple[ExistingTicket, ...]:
        """The tickets already on the sprint, by name. A second run
        that is not told what the first one wrote writes it again.
        Named from the ticket's own assignee, as the planning team
        leaves out people who build nothing yet still hold tickets."""
        return tuple(
            ExistingTicket(
                code=t.code, title=t.title, status=t.status,
                assignee=user_first_name(t.assignee_user) if t.assignee_user else '',
            )
            for t in sprint.tasks.order_by('order').select_related('assignee_user').only(
                'code', 'title', 'status', 'order', 'assignee_user__first_name', 'assignee_user__email',
            )
        )
