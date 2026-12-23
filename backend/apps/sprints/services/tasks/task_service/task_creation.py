"""`TaskCreation` — writing tickets: one at a time, or a planner's batch of drafts or finished tickets."""

from __future__ import annotations

from datetime import date
from uuid import UUID

from django.db import transaction
from django.db.models import Max

from apps.sprints.models import (
    Sprint,
    SprintEventAction,
    SprintStatus,
    Task,
    TaskDomain,
    TaskPriority,
    TaskStatus,
)
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.flow.services import FlowMode
from apps.sprints.services.task_history.task_status_log import TaskStatusLog
from apps.sprints.services.tasks.task_service.task_draft_spec import TaskDraftSpec
from apps.sprints.signals import tasks_written

__all__ = ['TaskCreation']


class TaskCreation:
    """Part of `TaskService`: writing tickets: one at a time, or a planner's batch of drafts or finished tickets."""

    #: The gap `Task.order` keeps between neighbours, so a task can be moved
    #: between two others without renumbering the rest.
    ORDER_STEP = 1000

    @transaction.atomic
    def create_task(
        self,
        *,
        actor: ActorContext,
        sprint: Sprint,
        title: str,
        description: str = '',
        priority: str = TaskPriority.MEDIUM,
        assignee_user_id: UUID | None = None,
        assignee_agent_slug: str = '',
        due_date: date | None = None,
        domain: str = TaskDomain.GENERIC,
        secondary_domains: list[str] | None = None,
    ) -> Task:
        if sprint.status == SprintStatus.ARCHIVED:
            raise TaskMutationError(
                'Cannot create tasks on an archived sprint.',
            )
        if not sprint.code:
            raise TaskMutationError(
                'Cannot create tasks on a sprint with no code.',
            )

        next_order = (sprint.tasks.aggregate(Max('order'))['order__max'] or 0) + self.ORDER_STEP

        # Re-read the sprint with SELECT FOR UPDATE so two concurrent
        # task creations can't grab the same ordinal. The counter only
        # grows — even when tasks are deleted, the next code keeps
        # going up so references in PRs / comments / branches don't
        # collide with a freshly recycled number.
        locked = self._lock(sprint)
        ordinal = locked.next_task_number
        task_code = f'{locked.code}-{ordinal:03d}'
        locked.next_task_number = ordinal + 1
        locked.save(update_fields=['next_task_number', 'updated_at'])

        domain_slug = self._normalise_domain(domain)
        secondary_slugs = self._normalise_secondary_domains(secondary_domains)
        task = Task.objects.create(
            sprint=locked,
            status=FlowMode.first_status(locked.project),
            code=task_code,
            title=title,
            description=description,
            priority=priority,
            assignee_user_id=assignee_user_id,
            assignee_agent_slug=assignee_agent_slug,
            order=next_order,
            due_date=due_date,
            created_by_user=actor.user,
            created_by_agent_slug=actor.agent_slug,
            domain=domain_slug,
            secondary_domains=secondary_slugs,
        )
        TaskStatusLog().record(task)
        tasks_written.send(sender=Task, sprint=locked, tasks=[task])
        record_event(
            sprint=locked,
            task=task,
            action=SprintEventAction.TASK_CREATED,
            actor=actor,
            payload={
                'code': task_code,
                'title': title,
                'priority': priority,
                'assignee_user_id': str(assignee_user_id) if assignee_user_id else None,
                'assignee_agent_slug': assignee_agent_slug or None,
                'due_date': due_date.isoformat() if due_date else None,
                'domain': domain_slug,
                'secondary_domains': secondary_slugs,
            },
        )
        # Create-with-assignee is treated as a fresh assignment — the
        # previous assignee is None so the guard fires when a real
        # user was set. Agent-only assignments and unassigned drafts
        # stay silent.
        self._notify_task_assigned(task=task, actor=actor, previous_user_id=None)
        return task

    @transaction.atomic
    def bulk_create_drafts(
        self,
        *,
        actor: ActorContext,
        sprint: Sprint,
        specs: list[TaskDraftSpec],
    ) -> list[Task]:
        """Persist N draft tasks in one transaction and emit a single
        `tasks_drafted` event. Each task lands in `TaskStatus.DRAFT`
        with the short outline as its description — a Celery enricher
        replaces it with the full PM brief later, and announces the
        assignment when it does."""
        locked, created = self._bulk_insert(
            actor=actor,
            sprint=sprint,
            specs=specs,
            status=TaskStatus.DRAFT,
        )
        self._record_batch(
            locked,
            SprintEventAction.TASKS_DRAFTED,
            actor,
            created,
        )
        return created

    @transaction.atomic
    def bulk_create_tasks(
        self,
        *,
        actor: ActorContext,
        sprint: Sprint,
        specs: list[TaskDraftSpec],
        notify: bool = True,
    ) -> list[Task]:
        """Persist N finished tasks in one transaction.

        The sibling of `bulk_create_drafts`, for a caller whose
        descriptions are already the full brief — a sprint planned in
        one pass. Tickets land in `TODO` (the backlog on Flow), the event says they were
        created rather than drafted, and whoever was assigned one is
        told now. A drafted task's assignee hears about it when
        enrichment promotes it; a task born in `todo` never makes that
        crossing, so this is the only moment it can be said.

        `notify=False` is for the caller putting down a whole road map
        at once: seven sprints of tickets assigned in the same second
        is thirty mails for one thing the apprentice did once, and
        `RoadmapInstaller` sends the single message that covers all of
        it. Every other caller creates one sprint's worth at a time,
        which is a mail somebody wants."""
        locked, created = self._bulk_insert(
            actor=actor,
            sprint=sprint,
            specs=specs,
            status=FlowMode.first_status(sprint.project),
        )
        self._record_batch(
            locked,
            SprintEventAction.TASKS_CREATED,
            actor,
            created,
        )
        if notify:
            for task in created:
                self._notify_task_assigned(
                    task=task,
                    actor=actor,
                    previous_user_id=None,
                )
        return created

    def _bulk_insert(
        self,
        *,
        actor: ActorContext,
        sprint: Sprint,
        specs: list[TaskDraftSpec],
        status: str,
    ) -> tuple[Sprint, list[Task]]:
        """Lock the sprint once, allocate N codes + N order slots, and
        create the rows. Cheaper than `create_task` N times — each
        would re-aggregate Max('order') and SELECT FOR UPDATE."""
        if not specs:
            raise TaskMutationError('No task specs provided.')
        self.check_can_create_tasks(sprint)

        locked = self._lock(sprint)
        next_order = (locked.tasks.aggregate(Max('order'))['order__max'] or 0) + self.ORDER_STEP
        ordinal = locked.next_task_number

        created: list[Task] = []
        for offset, spec in enumerate(specs):
            user_id = spec.assignee_user_id
            agent_slug = (spec.assignee_agent_slug or '').strip()
            if user_id and agent_slug:
                raise TaskMutationError(
                    'Each draft must have at most one of assignee_user_id or assignee_agent_slug.',
                )
            priority = spec.priority or TaskPriority.MEDIUM
            if priority not in TaskPriority.values:
                raise TaskMutationError(
                    f'Unknown priority {priority!r} on draft {spec.title!r}.',
                )
            task = Task.objects.create(
                sprint=locked,
                code=f'{locked.code}-{ordinal + offset:03d}',
                title=spec.title,
                description=spec.short_description or '',
                status=status,
                priority=priority,
                assignee_user_id=user_id,
                assignee_agent_slug=agent_slug,
                order=next_order + offset * self.ORDER_STEP,
                created_by_user=actor.user,
                created_by_agent_slug=actor.agent_slug,
                domain=self._normalise_domain(spec.domain),
                secondary_domains=self._normalise_secondary_domains(
                    list(spec.secondary_domains),
                ),
            )
            self._link_motivating_notes(task=task, spec=spec)
            created.append(task)

        locked.next_task_number = ordinal + len(specs)
        locked.save(update_fields=['next_task_number', 'updated_at'])
        TaskStatusLog().record_many(created)
        tasks_written.send(sender=Task, sprint=locked, tasks=created)
        return locked, created

    @classmethod
    def _lock(cls, sprint: Sprint) -> Sprint:
        """The project's work fence, then the sprint, read again under them: a switch between Sprints and Flow that
        ran first may have closed it, or left the project on Flow, where tickets go on the board."""
        from apps.sprints.services.work_fence import WorkFence

        WorkFence.hold(sprint.project_id)
        locked = Sprint.with_backlog.select_for_update().select_related('project').get(pk=sprint.pk)
        cls.check_can_create_tasks(locked)
        if FlowMode.applies(locked.project) and not locked.is_backlog:
            raise TaskMutationError('This project runs on Flow now, so new tickets go on its board.')
        return locked

    @staticmethod
    def check_can_create_tasks(sprint: Sprint) -> None:
        """Raise `TaskMutationError` if no ticket could land on this
        sprint. Public so a caller about to spend minutes producing
        tickets can ask first — a plan refused at write time for a
        sprint with no code is a plan paid for and thrown away."""
        if sprint.status == SprintStatus.ARCHIVED:
            raise TaskMutationError(
                'Cannot create tasks on an archived sprint.',
            )
        if not sprint.code:
            raise TaskMutationError(
                'Cannot create tasks on a sprint with no code.',
            )
        if sprint.awaiting_acceptance:
            # A proposal is read and agreed to before anything is built
            # on it — by the planner or by hand. Acceptance is what
            # queues its tickets.
            raise TaskMutationError(
                'This sprint is waiting to be accepted. Accept it, and its tickets are written from the codebase.',
            )

    @staticmethod
    def _record_batch(
        locked: Sprint,
        action: str,
        actor: ActorContext,
        created: list[Task],
    ) -> None:
        record_event(
            sprint=locked,
            task=None,
            action=action,
            actor=actor,
            payload={
                'count': len(created),
                'tasks': [
                    {
                        'id': str(t.id),
                        'code': t.code,
                        'title': t.title,
                        'domain': t.domain,
                        'secondary_domains': list(t.secondary_domains or []),
                    }
                    for t in created
                ],
            },
        )

    @staticmethod
    def _link_motivating_notes(*, task: Task, spec: TaskDraftSpec) -> None:
        """Persist the apprentice-note → task linkage inside the
        bulk-create transaction so a task and its motivating notes
        always land together. Delegates to the projects-side service
        to keep cross-app coupling one-way (sprints → projects)."""
        if not spec.motivated_by_note_ids:
            return
        from apps.projects.services import NotesLinkToTasksService

        NotesLinkToTasksService.link(
            task=task,
            note_ids=spec.motivated_by_note_ids,
        )
