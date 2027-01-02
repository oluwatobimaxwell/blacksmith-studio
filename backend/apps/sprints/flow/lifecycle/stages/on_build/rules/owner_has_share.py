"""`OwnerHasShare` — new work waits for Build while its owner already has their share waiting in Deploy. Never counts
the ticket itself; urgent work and work sent back go in anyway."""

from __future__ import annotations

from typing import ClassVar

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.flow.lifecycle.rules.over_limit import OverLimit
from apps.sprints.models import Task, TaskStatus
from apps.sprints.flow.services.owner_share_full import OwnerShareFull


class OwnerHasShare(BaseRule):
    #: How many of an owner's tickets may wait in Deploy before they start another.
    SHARE: ClassVar[int] = 2

    def check(self, step: FlowStep) -> None:
        if OverLimit.allowed(step.task, step.source, step.target, force=step.move.force):
            return
        waiting = self.waiting(step.task)
        if waiting >= self.SHARE:
            raise OwnerShareFull(
                f'Its owner has {waiting} tickets waiting in Deploy. Accept one of those before starting another.',
                stage=step.target,
                source=step.source,
            )

    @classmethod
    def lets_in(cls, task: Task, source: str, target: str) -> bool:
        """Whether this rule takes the ticket, as `check` does: urgent work and work sent back always, else while its
        owner has room."""
        return OverLimit.allowed(task, source, target) or cls.waiting(task) < cls.SHARE

    @staticmethod
    def waiting(task: Task) -> int:
        """The owner's other tickets waiting in Deploy."""
        return (
            Task.objects.filter(
                sprint_id=task.sprint_id, assignee_user_id=task.assignee_user_id, status=TaskStatus.DEPLOY
            )
            .exclude(pk=task.pk)
            .count()
        )
