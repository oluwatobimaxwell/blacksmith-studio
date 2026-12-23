"""`ToFlow` — a project moving from sprints to Flow."""

from __future__ import annotations

from django.db.models import Q

from apps.projects.models import DeliveryMode, Project
from apps.sprints.models import Goal, Sprint, SprintStatus, Task
from apps.sprints.services.actor import ActorContext
from apps.sprints.flow.services.switch.flow_status_of import FlowStatusOf
from apps.sprints.flow.services.switch.switch_direction import SwitchDirection
from apps.sprints.flow.services.switch.switch_move import SwitchMove
from apps.sprints.flow.services.switch.switch_plan import SwitchPlan


class ToFlow(SwitchDirection):
    """Each running or planned sprint with work or a goal, and each completed one still holding open work, becomes a
    goal, keeping its name, goal and brief. Its open tickets, and the backlog's, go onto the board at the stage
    `FlowStatusOf` gives. Running sprints are completed and
    planned ones archived, their finished tickets left on them as history, and their booked calls cancelled. A
    project may start over its limits: nothing is pushed back."""

    TO = DeliveryMode.FLOW

    def plan(self, project: Project) -> SwitchPlan:
        from apps.sprints.services import ProjectBacklog

        board = ProjectBacklog().for_project(project)
        open_work = Task.objects.exclude(status__in=self.STAYING)
        # A completed sprint can keep unfinished work, left there when it closed: that work comes onto the board too.
        sprints = list(
            Sprint.objects.filter(project=project)
            .filter(
                Q(status__in=(SprintStatus.ACTIVE, SprintStatus.PLANNED))
                | Q(status=SprintStatus.COMPLETED, tasks__in=open_work)
            )
            .distinct()
            .order_by('number')
        )
        tickets = list(
            Task.objects.filter(Q(sprint__in=sprints) | Q(sprint=board))
            .exclude(status__in=self.STAYING)
            .select_related('sprint__project')
            .order_by('sprint__number', 'order')
        )
        plan = SwitchPlan(to=self.TO)
        status_of = FlowStatusOf()
        for task in tickets:
            status, spec_approved, reason = status_of.of(task)
            plan.moves.append(
                SwitchMove(
                    task=task,
                    target=board,
                    status=status,
                    from_sprint=task.sprint,
                    spec_approved=spec_approved,
                    blocked_reason=reason,
                )
            )
        with_work = {move.from_sprint.pk for move in plan.moves}
        plan.goals_from = [sprint for sprint in sprints if sprint.pk in with_work or sprint.goal.strip()]
        plan.completed = [sprint for sprint in sprints if sprint.status == SprintStatus.ACTIVE]
        plan.archived = [sprint for sprint in sprints if sprint.status == SprintStatus.PLANNED]
        plan.call_ids = self._booked_calls(sprints)
        plan.dependencies_dropped = self.dependencies_dropped(project, plan)
        return plan

    def apply(self, *, actor: ActorContext, project: Project, plan: SwitchPlan) -> None:
        from apps.ai.models import Call, CallStatus
        from apps.sprints.services import SprintService

        goals = {
            sprint.pk: Goal.objects.create(
                project=project,
                title=sprint.name,
                outcome=sprint.goal,
                brief=sprint.brief,
                order=number,
                from_sprint=sprint,
                owner=actor.user,
            )
            for number, sprint in enumerate(plan.goals_from)
        }
        self.move_tickets(actor=actor, plan=plan, goals=goals)
        for sprint in plan.completed:
            SprintService().complete_sprint(actor=actor, sprint=sprint, notify=False)
        for sprint in plan.archived:
            SprintService().archive_sprint(actor=actor, sprint=sprint)
        Call.objects.filter(pk__in=plan.call_ids).update(status=CallStatus.CANCELLED)
        self.record(actor=actor, project=project)

    @staticmethod
    def _booked_calls(sprints: list[Sprint]) -> list:
        from apps.ai.models import Call, CallStatus

        ids = [call for sprint in sprints for call in (sprint.kickoff_call_id, sprint.retro_call_id) if call]
        return list(Call.objects.filter(pk__in=ids, status=CallStatus.SCHEDULED).values_list('pk', flat=True))
