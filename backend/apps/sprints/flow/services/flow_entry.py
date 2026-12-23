from __future__ import annotations

from django.db.models import Q

from apps.sprints.models import CLOSED_STATUSES, Sprint, Task, TaskDependency, TaskStatus
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.flow.services.flow_limits import FlowLimits
from apps.sprints.flow.services.flow_mode import FlowMode
from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.flow.services.stage_full import StageFull


class FlowEntry:
    """The one place that decides whether a ticket may enter a status by its project's delivery mode: a sprint
    ticket never enters Flow's own; a Flow ticket enters a stage once it has what the stage needs, and there is room.

    Work sent back always gets in, and so does an urgent ticket. `force` skips the limit only for work GitHub has
    merged already. The board is locked and what the rules read on the ticket read afresh before anything is
    decided, so two moves on one board happen one after the other.

    Lock order: the project (`WorkFence`), then the board, then the ticket. Anything that writes a ticket and then
    moves it in one transaction calls `lock` before its first write, so it never holds the ticket while waiting.
    """

    #: A new ticket waits for Build while its owner already has this many waiting in Deploy.
    OWNER_DEPLOY_SHARE = 2
    DESIGN_OPEN = 'Its design review is still open. Review its design before you approve it.'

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

    def check(self, task: Task, status: str, *, force: bool = False) -> None:
        label = TaskStatus(status).label
        if not FlowMode.applies(task.sprint.project):
            if status in FlowStages.FLOW_ONLY:
                raise TaskMutationError(f'Only a Flow project has a {label} column, so a ticket cannot move there.')
            return
        if status not in FlowStages.ON_FLOW:
            raise TaskMutationError(f'Flow has no {label} column, so a ticket cannot move there.')
        self.lock(task)
        if status == task.status or status in (TaskStatus.DRAFT, TaskStatus.CANCELLED):
            return
        self._require_ready(task, status)
        if status == TaskStatus.DONE and not force:
            self._require_design_reviewed(task)
        if self._over_limit_allowed(task, status, force=force):
            return
        if status == TaskStatus.BUILD:
            self._require_owner_share(task)
        self._require_room(task, status)

    @classmethod
    def held_only_by_room(cls, task: Task, stage: str) -> bool:
        """Whether a full `stage` is the one thing `check` would refuse the ticket for: it has what the stage needs,
        is not let in over the limit, and its owner has room for more. Reads only; takes no lock."""
        if not cls.ready(task, stage) or cls._over_limit_allowed(task, stage):
            return False
        return stage != TaskStatus.BUILD or cls.owner_has_room(task)

    @classmethod
    def owner_has_room(cls, task: Task) -> bool:
        """The ticket's owner has fewer than `OWNER_DEPLOY_SHARE` others waiting on them in Deploy."""
        return cls._owner_waiting(task) < cls.OWNER_DEPLOY_SHARE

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

    @classmethod
    def refusal_to_merge(cls, task: Task) -> str:
        """Why a Flow ticket's pull request may not merge yet, or '': only from Deploy, once Test has passed and its
        design review, where it needs one, has approved it."""
        if not FlowMode.applies(task.sprint.project):
            return ''
        if task.status != TaskStatus.DEPLOY:
            return (
                f'This ticket is in {TaskStatus(task.status).label}. '
                'On Flow a ticket merges from Deploy, once Test passes.'
            )
        return cls.DESIGN_OPEN if cls._design_open(task) else ''

    @classmethod
    def _require_design_reviewed(cls, task: Task) -> None:
        """A ticket is approved in Deploy only after its design review, where it needs one. Merged on GitHub
        already (`force`), it closes anyway: the change has shipped."""
        if cls._design_open(task):
            raise TaskMutationError(cls.DESIGN_OPEN)

    @staticmethod
    def _design_open(task: Task) -> bool:
        from apps.sprints.services.tasks.stage_routes.stage_route import StageRoute

        return StageRoute.design_left(task)

    @staticmethod
    def unworkable(prefix: str = '') -> Q:
        """The tickets, through `prefix`, `refusal_to_build` refuses: on Flow, and outside `FlowStages.CODE_WORK`."""
        return FlowMode.projects(f'{prefix}sprint__project__') & ~Q(**{f'{prefix}status__in': FlowStages.CODE_WORK})

    @classmethod
    def require_buildable(cls, task: Task) -> None:
        refusal = cls.refusal_to_build(task)
        if refusal:
            raise TaskMutationError(refusal)

    @classmethod
    def ready(cls, task: Task, stage: str) -> bool:
        """Whether the ticket has what `stage` needs, room aside."""
        try:
            cls._require_ready(task, stage)
        except TaskMutationError:
            return False
        return True

    @staticmethod
    def _require_ready(task: Task, stage: str) -> None:
        if stage == TaskStatus.SPECS and not task.intent_approved_at:
            raise TaskMutationError('Approve the intent before the ticket moves to Specs.')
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

    @classmethod
    def _over_limit_allowed(cls, task: Task, stage: str, *, force: bool = False) -> bool:
        """Urgent work and work sent back go in over the limit, and with `force` work GitHub has merged already."""
        return task.expedite or FlowStages.is_back(task.status, stage) or (force and cls._merged(task))

    @staticmethod
    def _owner_waiting(task: Task) -> int:
        """The owner's other tickets waiting in Deploy."""
        return (
            Task.objects.filter(
                sprint_id=task.sprint_id, assignee_user_id=task.assignee_user_id, status=TaskStatus.DEPLOY
            )
            .exclude(pk=task.pk)
            .count()
        )

    def _require_owner_share(self, task: Task) -> None:
        """New work waits while its owner has their share waiting in Deploy. Never this ticket itself."""
        waiting = self._owner_waiting(task)
        if waiting >= self.OWNER_DEPLOY_SHARE:
            raise TaskMutationError(
                f'Its owner has {waiting} tickets waiting in Deploy. Accept one of those before starting another.',
            )

    @staticmethod
    def _require_room(task: Task, stage: str) -> None:
        """Counted under the board's lock, taken in `check`."""
        limit = FlowLimits(task.sprint.project).of(stage)
        if limit is None:
            return
        holding = Task.objects.filter(sprint_id=task.sprint_id, status=stage).exclude(pk=task.pk)
        count = holding.count()
        if count >= limit.limit:
            tickets = list(holding.order_by('updated_at').values_list('code', flat=True))
            raise StageFull(stage=stage, count=count, limit=limit.limit, tickets=tickets)

    @staticmethod
    def _merged(task: Task) -> bool:
        from apps.github.services.code_review import MergedPrDone

        return MergedPrDone.applies(task)
