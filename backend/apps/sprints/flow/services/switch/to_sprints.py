"""`ToSprints` — a Flow project moving back to sprints."""

from __future__ import annotations

from django.utils import timezone

from apps.projects.models import DeliveryMode, Project
from apps.sprints.models import Goal, GoalState, Sprint, SprintStatus, Task
from apps.sprints.services.actor import ActorContext
from apps.sprints.flow.services.switch.sprint_status_of import SprintStatusOf
from apps.sprints.flow.services.switch.switch_direction import SwitchDirection
from apps.sprints.flow.services.switch.switch_move import SwitchMove
from apps.sprints.flow.services.switch.switch_plan import SwitchPlan


class ToSprints(SwitchDirection):
    """Each open ticket goes back to the sprint its goal was made from, reopened for it, at the status
    `SprintStatusOf` gives; one with no sprint to go back to waits on the backlog. Open goals close. Calls cancelled
    on the way to Flow stay cancelled."""

    TO = DeliveryMode.SPRINT

    def plan(self, project: Project) -> SwitchPlan:
        from apps.sprints.services import ProjectBacklog

        board = ProjectBacklog().for_project(project)
        tickets = (
            Task.objects.filter(sprint=board)
            .exclude(status__in=self.STAYING)
            .select_related('sprint__project', 'goal')
            .order_by('order')
        )
        plan = SwitchPlan(to=self.TO, goals_closed=list(Goal.objects.filter(project=project, state=GoalState.OPEN)))
        restorable = self._restorable(project)
        status_of = SprintStatusOf()
        for task in tickets:
            home = task.goal.from_sprint_id if task.goal and task.goal.state == GoalState.OPEN else None
            target = restorable.get(home, board)
            plan.moves.append(
                SwitchMove(
                    task=task,
                    target=target,
                    status=status_of.of(task),
                    from_sprint=task.sprint,
                    blocked_reason=task.blocked_reason,
                )
            )
        plan.restored = list(
            {move.target.pk: move.target for move in plan.moves if not move.target.is_backlog}.values()
        )
        plan.dependencies_dropped = self.dependencies_dropped(project, plan)
        return plan

    def apply(self, *, actor: ActorContext, project: Project, plan: SwitchPlan) -> None:
        for sprint in plan.restored:
            self._restore(actor, sprint)
        self.move_tickets(actor=actor, plan=plan)
        Goal.objects.filter(pk__in=[goal.pk for goal in plan.goals_closed]).update(
            state=GoalState.DROPPED, closed_at=timezone.now()
        )
        self.record(actor=actor, project=project)

    @staticmethod
    def _restorable(project: Project) -> dict:
        """The sprints a ticket may go back to, by id: an archived one, or a completed one while no other runs."""
        sprints = Sprint.objects.filter(project=project)
        statuses = [SprintStatus.ARCHIVED]
        if not sprints.filter(status=SprintStatus.ACTIVE).exists():
            statuses.append(SprintStatus.COMPLETED)
        return {sprint.pk: sprint for sprint in sprints.filter(status__in=statuses)}

    @staticmethod
    def _restore(actor: ActorContext, sprint: Sprint) -> None:
        from apps.sprints.services import SprintService

        if sprint.status == SprintStatus.ARCHIVED:
            SprintService().reopen_sprint(actor=actor, sprint=sprint)
        else:
            SprintService().resume_sprint(actor=actor, sprint=sprint)
