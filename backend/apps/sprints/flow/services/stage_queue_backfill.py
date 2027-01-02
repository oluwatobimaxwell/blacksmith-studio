"""`StageQueueBackfill` — once, on upgrade to the stage queues: the tickets the retries the queues replaced would still
have moved on, put in the queue of the stage they were owed. A ticket approved since it entered its drafting stage,
with its project moving tickets on once approved, waits for the next stage as its approver's move; a ticket whose
checks passed in Review or Test waits as the check's move. Safe to run again: a ticket already waiting is left."""

from __future__ import annotations

from django.db.models import F

from apps.projects.models import Project
from apps.sprints.models import StageQueueEntry, StageQueueState, Task, TaskStatus
from apps.sprints.services.actor import ActorContext

__all__ = ['StageQueueBackfill']


class StageQueueBackfill:
    def run(self) -> int:
        """Returns how many tickets were put in a queue."""
        from apps.sprints.flow.services.flow_mode import FlowMode

        return sum(self._project(project) for project in Project.objects.filter(FlowMode.projects()))

    def _project(self, project: Project) -> int:
        """The board is published once for the project, not once a ticket."""
        from apps.sprints.flow.services.stage_queue import StageQueue

        held = self._approved(project) + self._past_checks(project)
        if held:
            StageQueue.publish(project)
        return held

    def _approved(self, project: Project) -> int:
        from apps.sprints.flow.lifecycle.drafts import DraftRegistry
        from apps.sprints.flow.services.flow_entry import FlowEntry
        from apps.sprints.flow.services.flow_settings_service import FlowSettingsService
        from apps.sprints.flow.services.stage_entry import StageEntry

        settings = FlowSettingsService.of(project)
        held = 0
        for draft in DraftRegistry.all():
            if not draft.moves_on(settings):
                continue
            tickets = StageEntry.annotated(self._tickets(project, draft.stage)).filter(
                **{f'{draft.approved_at_field}__gte': F('entered_at')}
            )
            for task in tickets:
                if FlowEntry.ready(task, draft.next_stage):
                    asker = draft.approved_by(task) or project.user
                    held += self._hold(task, draft.next_stage, asked_by=asker, approved_part=draft.part)
        return held

    def _past_checks(self, project: Project) -> int:
        from apps.ai.team_duties import TeamDuties
        from apps.sprints.services.tasks.stage_routes.stage_routes import StageRoutes

        route, held = StageRoutes.FLOW, 0
        for task in self._tickets(project, TaskStatus.REVIEW, TaskStatus.TEST):
            target = route.past_review(task) if task.status == TaskStatus.REVIEW else route.past_qa(task)
            if target:
                held += self._hold(
                    task, target, asked_by=project.user, agent_slug=TeamDuties.reviewer_slug(), forced=True,
                )
        return held

    @staticmethod
    def _tickets(project: Project, *statuses: str):
        return Task.objects.filter(
            sprint__project=project, sprint__is_backlog=True, status__in=statuses, blocked_at__isnull=True,
        ).select_related('sprint__project', 'assignee_user')

    @staticmethod
    def _hold(
        task: Task, stage: str, *, asked_by, agent_slug: str = '', forced: bool = False, approved_part: str = '',
    ) -> int:
        """Held as any refused move is (`StageQueue.hold`); a ticket already waiting is left."""
        from apps.sprints.flow.services.stage_queue import StageQueue

        if StageQueueEntry.objects.filter(task=task, state=StageQueueState.WAITING).exists():
            return 0
        actor = ActorContext(user=asked_by, agent_slug=agent_slug)
        StageQueue(task.sprint.project, stage).hold(
            task, actor=actor, forced=forced, source=task.status, approved_part=approved_part, publish=False,
        )
        return 1
