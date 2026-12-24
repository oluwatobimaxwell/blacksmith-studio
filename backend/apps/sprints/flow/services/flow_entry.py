from __future__ import annotations

from django.db.models import Q

from apps.sprints.flow.services.flow_mode import FlowMode
from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.models import Sprint, Task, TaskStatus
from apps.sprints.services.exceptions import TaskMutationError


class FlowEntry:
    """What the board, the studio and GitHub ask of a Flow ticket before it moves: the board's lock, whether it is
    ready for a stage, whether code may be written or merged. The moves themselves, and their rules, are Flow's state
    machine (`FlowMover`, with each stage's rules in `lifecycle/stages/`).

    The board is locked and what the rules read on the ticket read afresh before anything is decided, so two moves on
    one board happen one after the other.

    Lock order: the project (`WorkFence`), then the board, then the ticket. Anything that writes a ticket and then
    moves it in one transaction calls `lock` before its first write, so it never holds the ticket while waiting.
    """

    @staticmethod
    def lock(task: Task) -> None:
        """The project's work fence (`WorkFence`), then on Flow the board, then the ticket, and the whole ticket read
        again under the lock (its sprint, status, owner, approvals, pull request and checks) with the project's mode as
        it is now, for the rest of the transaction."""
        from apps.sprints.services.work_fence import WorkFence

        project = task.sprint.project
        WorkFence.hold_for(project)
        # Read again under the fence: a switch that ran first may have moved it.
        task.refresh_from_db(fields=['sprint'])
        if FlowMode.applies(project):
            list(Sprint.with_backlog.select_for_update().filter(pk=task.sprint_id).values_list('pk', flat=True))
        list(Task.objects.select_for_update().filter(pk=task.pk).values_list('pk', flat=True))
        task.refresh_from_db()
        task.sprint.refresh_from_db()
        task.sprint.project = project

    @classmethod
    def held_only_by_room(cls, task: Task, stage: str) -> bool:
        """Whether a full `stage` is the one thing `check` would refuse the ticket for: it has what the stage needs,
        is not let in over the limit, and its owner has room for more. Reads only; takes no lock."""
        from apps.sprints.flow.lifecycle.rules.over_limit import OverLimit

        if not cls.ready(task, stage) or OverLimit.allowed(task, task.status, stage):
            return False
        return stage != TaskStatus.BUILD or cls.owner_has_room(task)

    @staticmethod
    def owner_has_room(task: Task) -> bool:
        """The ticket's owner has room for more: fewer than their share waiting in Deploy (`OwnerHasShare`)."""
        from apps.sprints.flow.lifecycle.stages.on_build.rules.owner_has_share import OwnerHasShare

        return OwnerHasShare.has_room(task)

    @staticmethod
    def refusal_to_build(task: Task) -> str:
        """Why code may not be written on this ticket now, or ''. On Flow only in Build and after it."""
        if not FlowMode.applies(task.sprint.project) or task.status in FlowStages.CODE_WORK:
            return ''
        stage = TaskStatus(task.status).label
        if task.status in FlowStages.BEFORE_BUILD:
            return (
                f'This ticket is in {stage}. It needs an approved spec and a place in Build before any code is written.'
            )
        return f'This ticket is {stage.lower()}. Code is written once it is in Build.'

    @staticmethod
    def refusal_to_merge(task: Task) -> str:
        """Why a Flow ticket's pull request may not merge yet, or '': only from Deploy, once Test has passed."""
        if not FlowMode.applies(task.sprint.project) or task.status == TaskStatus.DEPLOY:
            return ''
        return (
            f'This ticket is in {TaskStatus(task.status).label}. On Flow a ticket merges from Deploy, once Test passes.'
        )

    @staticmethod
    def unworkable(prefix: str = '') -> Q:
        """The tickets, through `prefix`, `refusal_to_build` refuses: on Flow, and outside `FlowStages.CODE_WORK`."""
        return FlowMode.projects(f'{prefix}sprint__project__') & ~Q(**{f'{prefix}status__in': FlowStages.CODE_WORK})

    @classmethod
    def require_buildable(cls, task: Task) -> None:
        refusal = cls.refusal_to_build(task)
        if refusal:
            raise TaskMutationError(refusal)

    @staticmethod
    def ready(task: Task, stage: str) -> bool:
        """Whether the ticket has what `stage` needs, room and checks aside: the stage's readiness rules."""
        from apps.sprints.flow.lifecycle.moves.flow_move import FlowMove
        from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
        from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry

        return StageRegistry.ready(FlowStep(FlowMove(task), task.status, stage))
