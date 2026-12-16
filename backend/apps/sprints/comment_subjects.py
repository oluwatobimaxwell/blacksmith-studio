from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING
from uuid import UUID

from apps.ai.agent_registry import agent_registry
from apps.comments.subjects import CommentSubject, subjects
from utils.models import TeamMate

from apps.sprints.models import Sprint, Task
from apps.sprints.services.comment_reply.tool_policy import CommentThreadToolPolicy

if TYPE_CHECKING:
    from apps.ai.framework.agent import BaseAgent
    from apps.ai.framework.tool import Tool
    from apps.projects.models import Project


@dataclass(frozen=True)
class TaskCommentSubject:
    task: Task
    tool_policy: CommentThreadToolPolicy

    @classmethod
    def resolve(cls, subject_id: UUID) -> 'TaskCommentSubject | None':
        task = (
            Task.objects
            .select_related('sprint', 'sprint__project', 'assignee_user')
            .filter(pk=subject_id)
            .first()
        )
        if task is None:
            return None
        return cls(task=task, tool_policy=CommentThreadToolPolicy())

    def display_name(self) -> str:
        return f'Task: {self.task.title or self.task.code or self.task.pk}'

    def context_brief(self) -> str:
        sprint = self._sprint
        description = (self.task.description or '').strip() or '(none yet)'
        return (
            'You are replying to a comment on a task.\n'
            '\n'
            f'Sprint: {self._sprint_label(sprint)}\n'
            f'Task: {self.task.title or ""}\n'
            f'Status: {self.task.get_status_display()}\n'
            f'Priority: {self.task.get_priority_display()}\n'
            f'Assignee: {self._assignee_label()}\n'
            '\n'
            'Task description:\n'
            f'{description}'
        )

    def agent_candidates(self) -> list[str]:
        sprint = self._sprint
        if sprint is None:
            return []
        valid = set(agent_registry.teammates.keys())
        out: list[str] = []
        seen: set[str] = set()
        for slug in (
            sprint.members
            .exclude(agent_slug='')
            .values_list('agent_slug', flat=True)
        ):
            if slug in seen or slug not in valid:
                continue
            seen.add(slug)
            out.append(slug)
        return out

    def mention_pool(self) -> set[str]:
        return set(agent_registry.teammates.keys())

    def assigned_agent_slug(self) -> str:
        slug = (self.task.assignee_agent_slug or '').strip()
        return slug if slug in agent_registry.teammates else ''

    def tools_for(self, agent: 'BaseAgent') -> list['Tool']:
        return self.tool_policy.tools_for(
            agent, slug=agent.slug, sprint=self._sprint,
        )

    def project(self) -> 'Project | None':
        sprint = self._sprint
        return sprint.project if sprint is not None else None

    @property
    def _sprint(self) -> Sprint | None:
        return self.task.sprint

    @staticmethod
    def _sprint_label(sprint: Sprint | None) -> str:
        if sprint is None:
            return '(unscheduled)'
        return sprint.name or sprint.code or '(unscheduled)'

    def _assignee_label(self) -> str:
        mate = TeamMate.from_actor_fields(self.task, prefix='assignee')
        return mate.display_name if mate.is_set else 'Unassigned'


def register() -> None:
    subjects.register(
        'task', TaskCommentSubject.resolve, model=Task,
    )


# Static-check protocol conformance at import time.
_: type[CommentSubject] = TaskCommentSubject  # type: ignore[assignment]
