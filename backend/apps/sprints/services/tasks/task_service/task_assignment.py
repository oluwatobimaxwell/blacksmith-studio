"""`TaskAssignment` — who is on a ticket: its owner and the teammate writing it."""

from __future__ import annotations

from uuid import UUID

from django.db import transaction

from apps.sprints.models import (
    SprintEventAction,
    SprintStatus,
    Task,
)
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.exceptions import TaskMutationError

__all__ = ['TaskAssignment']


class TaskAssignment:
    """Part of `TaskService`: who is on a ticket: its owner and the teammate writing it."""

    @transaction.atomic
    def assign_task(
        self,
        *,
        actor: ActorContext,
        task: Task,
        user_id: UUID | None = None,
        agent_slug: str = '',
    ) -> Task:
        """Who is on this task now, as a wholesale write.

        Both columns are set to exactly what is passed, so omitting one
        clears it. That is what the agent tools and the admin console
        mean by reassigning. A caller that wants to change one and keep
        the other has to say so — see the task-page endpoint, which
        passes the current slug back in, and `assign_teammate`.
        """
        if task.sprint.status == SprintStatus.ARCHIVED:
            raise TaskMutationError('Cannot reassign on an archived sprint.')

        before = {
            'user_id': str(task.assignee_user_id) if task.assignee_user_id else None,
            'agent_slug': task.assignee_agent_slug or None,
        }
        task.assignee_user_id = user_id
        task.assignee_agent_slug = agent_slug
        task.save(
            update_fields=[
                'assignee_user', 'assignee_agent_slug', 'updated_at',
            ],
        )
        record_event(
            sprint=task.sprint,
            task=task,
            action=SprintEventAction.TASK_ASSIGNED,
            actor=actor,
            payload={
                'from': before,
                'to': {
                    'user_id': str(user_id) if user_id else None,
                    'agent_slug': agent_slug or None,
                },
            },
        )
        self._notify_task_assigned(
            task=task,
            actor=actor,
            previous_user_id=before['user_id'],
        )
        return task

    @transaction.atomic
    def assign_teammate(
        self,
        *,
        actor: ActorContext,
        task: Task,
        agent_slug: str | None = None,
    ) -> Task:
        """Put an agent on this task, or take it off.

        Three meanings, because the caller has three things to say:
        a slug names one, `''` takes the teammate off, and `None` asks
        for whoever the ticket's domain implies. The last is the one
        the UI uses — a person putting a teammate on a backend ticket
        has no reason to be made to pick the backend senior out of a
        list of eleven.

        Touches only the agent column: whoever owns the ticket keeps
        owning it, which is the whole point of the pair. Unlike
        `assign_task` this is the task page's own operation, so it
        carries the rules that surface has to obey — an agent only
        works tickets on a professional project that has switched
        teammates on. The agent tools are
        deliberately not held to it: a planner handing a ticket to a
        persona on an apprenticeship project is the older, display-only
        meaning of the same column, and it predates this.
        """
        if task.sprint.status == SprintStatus.ARCHIVED:
            raise TaskMutationError('Cannot reassign on an archived sprint.')

        slug = (
            self.default_teammate_for(task) if agent_slug is None
            else agent_slug.strip()
        )
        if slug:
            # Imported here: the agent registry pulls in every agent's tools, which import this app's models.
            from apps.ai.agent_registry import agent_registry

            if slug not in agent_registry.teammates:
                raise TaskMutationError(f'No such teammate: {slug!r}.')
            project = task.sprint.project
            # Two conditions, two sentences: the fixes are different,
            # and a reader told "teammates are off" on an
            # apprenticeship would go looking for a switch that is not
            # on that page.
            if not project.is_professional:
                raise TaskMutationError(
                    'Teammates work tickets on professional projects. '
                    'This one is an apprenticeship, where the code is '
                    'yours to write.',
                )
            if not project.allows_ai_teammates:
                raise TaskMutationError(
                    'AI teammates are switched off for this project. '
                    'Turn them on in the project settings first.',
                )

        before = task.assignee_agent_slug or None
        if before == (slug or None):
            return task

        task.assignee_agent_slug = slug
        task.save(update_fields=['assignee_agent_slug', 'updated_at'])
        record_event(
            sprint=task.sprint,
            task=task,
            action=SprintEventAction.TASK_ASSIGNED,
            actor=actor,
            payload={
                # The same shape `assign_task` writes, so one reader
                # serves both. `teammate` is what tells the feed this
                # was the agent half rather than a reassignment.
                'teammate': True,
                'from': {'agent_slug': before},
                'to': {'agent_slug': slug or None},
            },
        )
        return task

    @staticmethod
    def default_teammate_for(task: Task) -> str:
        """Who this ticket goes to when nobody names anyone.

        The ticket's domain is the answer, and `TicketAgents`
        owns that map — the same reason the serializer asks it who
        answers about a ticket rather than keeping a copy of the
        mapping. Imported inside the method because `apps.ai` imports
        back into this app.
        """
        from apps.ai.services.ticket_agents import TicketAgents

        return TicketAgents().implementer_for_task(task)
