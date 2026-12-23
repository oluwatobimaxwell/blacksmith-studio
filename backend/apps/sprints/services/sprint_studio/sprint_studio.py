"""`SprintStudio` — a sprint the team plans in the sprint plan, then commits."""

from __future__ import annotations

from datetime import date, timedelta

from django.db import transaction
from django.db.models import Count, QuerySet
from django.utils import timezone

from apps.projects.access import ProjectAccess
from apps.projects.models import NoteState, Project

from apps.sprints.models import Sprint, SprintEventAction, SprintStatus, TaskStatus
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.exceptions import SprintStudioError
from apps.sprints.services.sprint.sprint_service import SprintService
from apps.sprints.services.tasks.task_service import TaskService
from apps.sprints.signals import sprint_committed

__all__ = ['SprintStudio']


class SprintStudio:
    """Whoever may manage the project's sprints (`can_manage_sprints`)
    opens, commits and discards them, and can keep changing a sprint at
    any point in its life (`SprintPlan`). Nothing here asks a model for
    anything: the team writes the plan."""

    SPRINT_LENGTH_DAYS = 14

    def __init__(
        self,
        sprints: SprintService | None = None,
        tasks: TaskService | None = None,
    ) -> None:
        self._sprints = sprints or SprintService()
        self._tasks = tasks or TaskService()

    @staticmethod
    def drafts(project: Project) -> QuerySet[Sprint]:
        """The project's drafts, newest first, each with its task count."""
        return (
            Sprint.objects.filter(project=project, status=SprintStatus.DRAFT)
            .annotate(task_count=Count('tasks'))
            .order_by('-created_at')
        )

    @transaction.atomic
    def open(self, *, actor: ActorContext, project: Project) -> Sprint:
        ProjectAccess.require_can_manage_sprints(actor.user, project)
        start = self._next_monday(timezone.localdate())
        return self._sprints.create_sprint(
            actor=actor,
            project=project,
            name=None,
            start_date=start,
            end_date=start + timedelta(days=self.SPRINT_LENGTH_DAYS),
            awaiting_acceptance=False,
            draft=True,
        )

    def write(
        self,
        *,
        actor: ActorContext,
        sprint: Sprint,
        name: str | None = None,
        goal: str | None = None,
        brief: str | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> None:
        """The sprint's own fields, for a caller that has already checked
        who is asking (`SprintPlan`)."""
        if name is not None and not name.strip():
            raise SprintStudioError('A sprint needs a name.')
        if (start_date or sprint.start_date) >= (end_date or sprint.end_date):
            raise SprintStudioError('The sprint has to end after it starts.')
        self._sprints.change_fields(
            actor=actor,
            sprint=sprint,
            name=name.strip() if name is not None else None,
            goal=goal,
            start_date=start_date,
            end_date=end_date,
        )
        if brief is not None and brief != sprint.brief:
            sprint.brief = brief
            sprint.save(update_fields=['brief', 'updated_at'])

    @transaction.atomic
    def commit(self, *, actor: ActorContext, sprint: Sprint) -> Sprint:
        """The draft becomes the team's plan: its tickets go on the board.
        Nothing is written for it; the tickets are the ones the team
        wrote. One change, recorded once."""
        from apps.sprints.services.work_fence import WorkFence

        ProjectAccess.require_can_manage_sprints(actor.user, sprint.project)
        WorkFence.hold(sprint.project_id)
        sprint = Sprint.objects.select_for_update(of=('self',)).select_related('project__user').get(pk=sprint.pk)
        self._require_draft(sprint)
        if not sprint.goal.strip():
            raise SprintStudioError('Give the sprint a goal before committing it.')
        drafted = list(sprint.ordered_tasks().filter(status=TaskStatus.DRAFT))
        if not drafted:
            raise SprintStudioError('Add at least one task before committing the sprint.')

        sprint.status = SprintStatus.PLANNED
        sprint.save(update_fields=['status', 'updated_at'])
        self._tasks.promote_drafts(actor=actor, tasks=drafted)
        record_event(
            sprint=sprint,
            action=SprintEventAction.SPRINT_COMMITTED,
            actor=actor,
            payload={
                'tasks': len(drafted),
                'start_date': sprint.start_date.isoformat(),
                'end_date': sprint.end_date.isoformat(),
            },
        )
        sprint_committed.send(sender=Sprint, sprint=sprint)
        return sprint

    @transaction.atomic
    def discard(self, *, actor: ActorContext, sprint: Sprint) -> None:
        ProjectAccess.require_can_manage_sprints(actor.user, sprint.project)
        self._require_draft(sprint)
        sprint.planning_notes.update(sprint=None, state=NoteState.CAPTURED)
        sprint.delete()

    @staticmethod
    def _require_draft(sprint: Sprint) -> None:
        """Committing and discarding are what a draft is for; a sprint the
        team already committed stays."""
        if sprint.status != SprintStatus.DRAFT:
            raise SprintStudioError('This sprint has been committed, so it can no longer be committed or discarded.')

    @staticmethod
    def _next_monday(today: date) -> date:
        return today + timedelta(days=(7 - today.weekday()) % 7 or 7)
