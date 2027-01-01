"""`AgentToolContext` — what every agent tool works from: the run's grant, the ticket or chat it is about, the
project, and who it acts as."""

from __future__ import annotations

from functools import cached_property
from typing import Any

__all__ = ['AgentToolContext']


class AgentToolContext:
    def __init__(self, grant: Any) -> None:
        self.grant = grant
        self.task = grant.sandbox.task
        self.session = grant.sandbox.session
        #: The ticket, or the project session for a chat about no ticket: what its work tools read and write.
        self.subject = self.task if self.task is not None else self.session
        self.project = grant.sandbox.project

    @classmethod
    def for_token(cls, token: str) -> 'AgentToolContext | None':
        """The context of the live grant a token opens, or None: no such grant, or its sandbox is about neither a ticket
        nor a chat. The one way an agent's tools, and its connectors, are let in."""
        from apps.sandboxes.services.git_gate import GitGrants

        grant = GitGrants().find(token)
        sandbox = getattr(grant, 'sandbox', None)
        if sandbox is None or (sandbox.task_id is None and sandbox.session_id is None):
            return None
        return cls(grant)

    @property
    def actor(self):
        """Who the session acts as: the grant's actor, or the ticket's owner, or the person in the project session."""
        if self.grant.actor is not None:
            return self.grant.actor
        return self.task.assignee_user if self.task is not None else self.session.user

    @cached_property
    def turn(self):
        """The turn under way in the session the call comes from: what Flow asked of it (`TaskRun.flow`) is what a
        stage's tools check. None between turns."""
        from apps.sprints.services.runs.task_run_service import TaskRunService

        return TaskRunService.live_run_for(self.subject)

    @cached_property
    def ticket(self):
        """The ticket the tools work on: the computer's own, or in a chat the one the stage turn under way was asked
        about (the reviewer reviewing a ticket in its chat). None in a chat with no stage turn under way."""
        if self.task is not None:
            return self.task
        from apps.sprints.models import Task
        from apps.sprints.services.runs.stage_turn import StageTurn

        stage = StageTurn.of(self.turn)
        if stage is None or not stage.task_id:
            return None
        return Task.objects.filter(pk=stage.task_id, sprint__project=self.project).first()

    @property
    def agent_slug(self) -> str:
        """The agent taking the turn under way, which on a Flow ticket may be a stage agent, not the chat's own; with
        no turn under way, the teammate the chat is with."""
        if self.turn is not None and self.turn.agent_slug:
            return self.turn.agent_slug
        return (self.task.assignee_agent_slug if self.task is not None else self.session.agent_slug) or ''

    @property
    def what(self) -> str:
        """What the chat is about, as the agent is told it."""
        return 'ticket' if self.task is not None else 'chat'

    @cached_property
    def latest_view(self) -> dict[str, Any]:
        """The page the developer last wrote from, as its message keeps it; empty when they wrote from elsewhere."""
        from apps.sprints.models import TaskMessage
        from apps.sprints.utils.subject_ids import runs_of

        return (
            TaskMessage.objects.filter(**runs_of(self.subject))
            .order_by('-created_at')
            .values_list('view', flat=True)
            .first()
            or {}
        )
