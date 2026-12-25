"""`TicketOwner` — a stage whose work is done in the owner's chat gets a ticket with an owner: the person who moves an
unowned ticket into it takes it, in the move's transaction, before the stage's actions are queued. A move nobody made,
such as automatic pulling, leaves it unowned, and the actions say to assign someone."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep


class TicketOwner:
    def take(self, step: FlowStep) -> None:
        from apps.sprints.services.tasks.task_service import TaskService

        task, actor = step.task, step.move.actor
        if task.assignee_user_id is not None or actor is None or actor.agent_slug or actor.user is None:
            return
        TaskService().assign_task(
            actor=actor, task=task, user_id=actor.user.pk, agent_slug=task.assignee_agent_slug or ''
        )
