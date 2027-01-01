from __future__ import annotations

from django.db import transaction
from django.utils import timezone

from apps.sprints.models import CLOSED_STATUSES, SprintEventAction, Task
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.flow.services.flow_mode import FlowMode


class FlowBlock:
    """A Flow ticket marked blocked, with what blocks it, or cleared. It keeps its stage and its place in the count:
    Flow does not use the blocked status, which loses where the ticket was. Anyone on the project.

    A stage's agent that cannot see its stage through hands the ticket back (`hand_back`): blocked with why, the
    agent named, and its owner told. Nothing moves it on its own until a person unblocks it, which on an automatic
    stage starts the agent's part again (`StageRestart`)."""

    @transaction.atomic
    def block(self, *, actor: ActorContext, task: Task, reason: str) -> Task:
        reason = reason.strip()
        if not reason:
            raise TaskMutationError('Say what blocks the ticket.')
        return self._set(actor, task, reason)

    @transaction.atomic
    def hand_back(self, *, actor: ActorContext, task: Task, reason: str) -> Task:
        """`actor` is the agent handing it back, on its owner's behalf."""
        from apps.notifications.enums import NotificationEvent
        from apps.sprints.flow.lifecycle.actions.flow_agent_runs import FlowAgentRuns
        from apps.sprints.flow.lifecycle.work.flow_notices import FlowNotices

        reason = reason.strip()
        if not actor.agent_slug or not reason:
            raise TaskMutationError('An agent hands a ticket back, saying why.')
        task = self._set(actor, task, reason, handed_back=True)
        transaction.on_commit(lambda: FlowAgentRuns().ticket_changed(task))
        occasion = f'needs-you:{task.blocked_at.isoformat()}'
        transaction.on_commit(
            lambda: FlowNotices().tell_owner(task, NotificationEvent.FLOW_NEEDS_YOU, occasion=occasion)
        )
        return task

    @transaction.atomic
    def unblock(self, *, actor: ActorContext, task: Task, note: str = '') -> Task:
        """Cleared, and on an automatic stage its agent's part picked up again where it stopped when an agent had
        handed it back or its run failed (`StageRestart`), with `note` for that agent."""
        from apps.sprints.flow.lifecycle.actions.stage_restart import StageRestart

        handed_back = bool(task.blocked_by_agent_slug)
        task = self._set(actor, task, '')
        transaction.on_commit(lambda: StageRestart().run(task, handed_back=handed_back, note=note), robust=True)
        return task

    @staticmethod
    def _set(actor: ActorContext, task: Task, reason: str, *, handed_back: bool = False) -> Task:
        FlowMode.require(task.sprint.project)
        FlowEntry.lock(task)
        if task.status in CLOSED_STATUSES:
            raise TaskMutationError('This ticket is closed, so nothing blocks it.')
        if reason == task.blocked_reason:
            return task
        before = task.blocked_reason or None
        task.blocked_reason = reason
        task.blocked_at = timezone.now() if reason else None
        task.blocked_by_agent_slug = actor.agent_slug if handed_back else ''
        task.save(update_fields=['blocked_reason', 'blocked_at', 'blocked_by_agent_slug', 'updated_at'])
        record_event(
            sprint=task.sprint,
            task=task,
            action=SprintEventAction.TASK_UPDATED,
            actor=actor,
            payload={'changes': {'blocked': {'from': before, 'to': reason or None}}},
        )
        return task
