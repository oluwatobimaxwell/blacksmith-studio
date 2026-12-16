"""`TaskOutline` — one ticket in a batch the agent writes for a sprint."""

from __future__ import annotations

from pydantic import Field

from apps.sprints.models import TaskDomain, TaskPriority

from studio.agent.tools.base import ToolArguments

__all__ = ['TaskOutline']


class TaskOutline(ToolArguments):
    title: str = Field(max_length=200)
    description: str
    priority: TaskPriority = TaskPriority.MEDIUM
    assignee_user_id: str | None = None
    assignee_agent_slug: str = ''
    domain: TaskDomain
    secondary_domains: list[TaskDomain] = Field(default_factory=list)
    motivated_by_note_ids: list[str] = Field(default_factory=list)
