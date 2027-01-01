"""`StageTurn` — a turn Flow started, read from what it was asked (`TaskRun.flow`): which ticket, in which stage, and
the agent's part in it. The one way to tell a stage agent's turn from the chat's own, whatever their slugs (in Studio
every part is played by the one agent), and what a stage's tools check before they act for it."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.sprints.models.enums.flow_role import FlowRole

if TYPE_CHECKING:
    from apps.sprints.models import Task, TaskRun

__all__ = ['StageTurn']

#: The stage agents, each doing a stage's part in place of its owner, in a session of its own.
STAGE_ROLES = frozenset({FlowRole.PLANNER, FlowRole.REVIEWER, FlowRole.TESTER, FlowRole.RELEASER})


class StageTurn:
    def __init__(self, flow: dict[str, Any]) -> None:
        self.flow = flow

    @staticmethod
    def record(flow: dict[str, Any] | None, ticket: Task | None) -> dict[str, Any]:
        """What a turn started on a Flow message keeps: the message's `flow`, with its ticket's id. Empty for a
        message a person sent."""
        if not flow or ticket is None:
            return {}
        return {**flow, 'task': str(ticket.pk)}

    @staticmethod
    def teammate(task: Task, agent_slug: str) -> dict[str, Any]:
        """What a turn keeps when Flow hands the ticket to its teammate to build: no Flow message, only the brief."""
        return {'stage': task.status, 'agent': agent_slug, 'role': FlowRole.TEAMMATE, 'task': str(task.pk)}

    @staticmethod
    def reviewer(task: Task, agent_slug: str) -> dict[str, Any]:
        """What a turn keeps when the reviewer is asked to review the ticket's pull request in its chat outside a Flow
        move: no Flow message, only the ask, so the turn is still told apart from the chat's own agent's."""
        return {'stage': task.status, 'agent': agent_slug, 'role': FlowRole.REVIEWER, 'task': str(task.pk)}

    @classmethod
    def of(cls, turn: TaskRun | None) -> StageTurn | None:
        """The turn as Flow asked it, or None for a turn a person started (or no turn)."""
        if turn is None or not turn.flow:
            return None
        return cls(turn.flow)

    @property
    def role(self) -> str:
        return '' if self.reports else self.flow.get('role', '')

    @property
    def reports(self) -> bool:
        """The chat's own agent telling the person how a stage agent's part ended."""
        return bool(self.flow.get('reports'))

    @property
    def is_stage_part(self) -> bool:
        """A stage agent doing its stage's part, not the chat's own agent at work on the ticket."""
        return self.role in STAGE_ROLES

    @property
    def task_id(self) -> str:
        """The ticket Flow asked the turn about, '' for none."""
        return self.flow.get('task') or ''

    def is_of(self, role: str, task: Task) -> bool:
        """The `role`'s own turn on `task`, in the stage the ticket is in now."""
        return self.role == role and self.task_id == str(task.pk) and self.flow.get('stage') == task.status

    @classmethod
    def part_of(cls, turn: TaskRun) -> str:
        """The stage part a turn plays: a stage agent's role, or '' for the chat's own agent (a person's turn, the
        teammate's, a report)."""
        stage = cls.of(turn)
        return stage.role if stage is not None and stage.is_stage_part else ''

    @staticmethod
    def part(role: str) -> str:
        """The part an agent asked as `role` plays: the role for a stage agent, else '' (the chat's own)."""
        return role if role in STAGE_ROLES else ''
