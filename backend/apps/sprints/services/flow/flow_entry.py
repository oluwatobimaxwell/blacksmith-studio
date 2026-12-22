from __future__ import annotations

from apps.sprints.models import CLOSED_STATUSES, Sprint, Task, TaskDependency, TaskStatus
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.flow.flow_limits import FlowLimits
from apps.sprints.services.flow.flow_mode import FlowMode
from apps.sprints.services.flow.flow_stages import FlowStages
from apps.sprints.services.flow.stage_full import StageFull


class FlowEntry:
    """The one place that decides whether a ticket may enter a status by its project's delivery mode: a sprint
    ticket never enters Flow's own; a Flow ticket enters a stage once it has what the stage needs, and there is room.

    Work sent back always gets in, and so does an urgent ticket. `force` skips the limit only for work GitHub has
    merged already. The board row is locked before counting, so two people cannot take the last place.
    """

    #: A new ticket waits for Build while its owner already has this many waiting in Deploy.
    OWNER_DEPLOY_SHARE = 2

    def check(self, task: Task, status: str, *, force: bool = False) -> None:
        label = TaskStatus(status).label
        if not FlowMode.applies(task.sprint.project):
            if status in FlowStages.FLOW_ONLY:
                raise TaskMutationError(f'Only a Flow project has a {label} column, so a ticket cannot move there.')
            return
        if status not in FlowStages.ON_FLOW:
            raise TaskMutationError(f'Flow has no {label} column, so a ticket cannot move there.')
        if status == task.status or status in (TaskStatus.DRAFT, TaskStatus.CANCELLED):
            return
        self._require_ready(task, status)
        if task.expedite or FlowStages.is_back(task.status, status) or (force and self._merged(task)):
            return
        self._require_room(task, status)

    @staticmethod
    def require_buildable(task: Task) -> None:
        """Code is written only in Build and after it: a Flow ticket before it needs its spec approved and a place."""
        if FlowMode.applies(task.sprint.project) and task.status in FlowStages.BEFORE_BUILD:
            stage = TaskStatus(task.status).label
            raise TaskMutationError(
                f'This ticket is in {stage}. It needs an approved spec and a place in Build before any code is written.',
            )

    def _require_ready(self, task: Task, stage: str) -> None:
        if stage == TaskStatus.DESIGN and not task.intent_approved_at:
            raise TaskMutationError('Approve the intent before the ticket moves to Design.')
        if stage != TaskStatus.BUILD:
            return
        if not task.spec_approved_at:
            raise TaskMutationError('Approve the spec before the ticket moves to Build.')
        if task.assignee_user_id is None:
            raise TaskMutationError('Give this ticket an owner before it moves to Build.')
        unfinished = TaskDependency.objects.filter(task=task).exclude(depends_on__status__in=CLOSED_STATUSES)
        if unfinished.exists():
            codes = ', '.join(unfinished.values_list('depends_on__code', flat=True))
            raise TaskMutationError(f'This ticket waits on {codes}. Finish or cancel those first.')
        waiting = Task.objects.filter(
            sprint_id=task.sprint_id,
            assignee_user_id=task.assignee_user_id,
            status=TaskStatus.DEPLOY,
        ).count()
        if waiting >= self.OWNER_DEPLOY_SHARE:
            raise TaskMutationError(
                f'Its owner has {waiting} tickets waiting in Deploy. Accept one of those before starting another.',
            )

    @staticmethod
    def _require_room(task: Task, stage: str) -> None:
        limit = FlowLimits(task.sprint.project).of(stage)
        if limit is None:
            return
        board = Sprint.with_backlog.select_for_update().get(pk=task.sprint_id)
        holding = board.tasks.filter(status=stage).exclude(pk=task.pk)
        count = holding.count()
        if count >= limit.limit:
            tickets = list(holding.order_by('updated_at').values_list('code', flat=True))
            raise StageFull(stage=stage, count=count, limit=limit.limit, tickets=tickets)

    @staticmethod
    def _merged(task: Task) -> bool:
        from apps.github.services.code_review import MergedPrDone

        return MergedPrDone.applies(task)
