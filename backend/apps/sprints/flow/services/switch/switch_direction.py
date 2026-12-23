"""`SwitchDirection` — one way a project moves between Sprints and Flow: what it would change, and making it."""

from __future__ import annotations

from abc import ABC, abstractmethod
from collections import defaultdict

from django.db import transaction
from django.utils import timezone

from apps.projects.models import Project
from apps.sprints.models import FlowSettings, SprintEventAction, TaskDependency, TaskStatus
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.task_history.task_status_log import TaskStatusLog
from apps.sprints.flow.services.switch.switch_move import SwitchMove
from apps.sprints.flow.services.switch.switch_plan import SwitchPlan


class SwitchDirection(ABC):
    #: The delivery mode this direction moves a project to.
    TO: str

    #: Left where they are: finished work stays on its sprint, and drafts and cancelled tickets are off the board.
    STAYING = (TaskStatus.DONE, TaskStatus.DRAFT, TaskStatus.CANCELLED)

    @abstractmethod
    def plan(self, project: Project) -> SwitchPlan:
        """Every change, read without making any."""

    @abstractmethod
    def apply(self, *, actor: ActorContext, project: Project, plan: SwitchPlan) -> None:
        """Make the changes `plan` lists, inside the caller's transaction."""

    @staticmethod
    def dependencies_dropped(project: Project, plan: SwitchPlan) -> list[tuple[str, str]]:
        """The dependencies the plan cannot keep, as `(ticket, needs)` codes: those whose two tickets end on different
        sprints once every move is made. Worked out for the whole plan, so one kept by where both tickets land is."""
        ends = {move.task.pk: move.target.pk for move in plan.moves}
        rows = TaskDependency.objects.filter(task__sprint__project=project).values_list(
            'task_id', 'task__sprint_id', 'task__code', 'depends_on_id', 'depends_on__sprint_id', 'depends_on__code'
        )
        return sorted(
            (code, needs_code)
            for task, sprint, code, needs, needs_sprint, needs_code in rows
            if ends.get(task, sprint) != ends.get(needs, needs_sprint)
        )

    @staticmethod
    def move_tickets(*, actor: ActorContext, plan: SwitchPlan, goals: dict | None = None) -> None:
        """Each ticket onto its target through `TaskMove`, so its code, branch and chats still match, then into its
        new status. `goals` by the sprint a ticket came from, on a move to Flow; none on a move back."""
        from apps.sprints.services.tasks.task_move import TaskMove

        by_target = defaultdict(list)
        for move in plan.moves:
            by_target[move.target].append(move.task)
        for target, tasks in by_target.items():
            TaskMove().move(actor=actor, tasks=tasks, target=target)
        for move in plan.moves:
            SwitchDirection._settle(actor, move, (goals or {}).get(move.from_sprint.pk))

    @staticmethod
    def _settle(actor: ActorContext, move: SwitchMove, goal) -> None:
        task, previous = move.task, move.task.status
        task.status, task.goal = move.status, goal
        task.blocked_reason = move.blocked_reason
        task.blocked_at = (task.blocked_at or timezone.now()) if move.blocked_reason else None
        fields = ['status', 'goal', 'blocked_reason', 'blocked_at', 'updated_at']
        if move.spec_approved:
            task.spec_approved_at, task.spec_approved_by = timezone.now(), actor.user
            fields += ['spec_approved_at', 'spec_approved_by']
        task.save(update_fields=fields)
        if previous != move.status:
            TaskStatusLog().record(task, from_status=previous)
            record_event(
                sprint=task.sprint,
                task=task,
                action=SprintEventAction.TASK_STATUS_CHANGED,
                actor=actor,
                payload={'from': previous, 'to': move.status},
            )

    def record(self, *, actor: ActorContext, project: Project) -> None:
        """The project set to `TO`, the switch kept on its Flow settings and its board's history, and, once it
        lands, one notice to its members and the board sent to open tabs."""
        from apps.sprints.services import ProjectBacklog

        previous = project.delivery_mode
        project.delivery_mode = self.TO
        project.save(update_fields=['delivery_mode', 'updated_at'])
        settings, _ = FlowSettings.objects.update_or_create(
            project=project, defaults={'switched_at': timezone.now(), 'switched_by': actor.user}
        )
        record_event(
            sprint=ProjectBacklog().for_project(project),
            action=SprintEventAction.SPRINT_UPDATED,
            actor=actor,
            payload={'changes': {'delivery_mode': {'from': previous, 'to': self.TO}}},
        )
        transaction.on_commit(lambda: self._announce(actor, project, settings.switched_at))

    def _announce(self, actor: ActorContext, project: Project, at) -> None:
        from apps.notifications.enums import NotificationEvent
        from apps.notifications.services import NotificationService
        from apps.sprints.flow.services.flow_board_live import FlowBoardLive

        NotificationService().notify_project_members(
            project=project,
            event=NotificationEvent.PROJECT_DELIVERY_SWITCHED,
            context={'delivery_mode': self.TO},
            exclude_user=actor.user,
            subject_id=f'{project.pk}:{at.isoformat()}',
        )
        FlowBoardLive().publish(project)
