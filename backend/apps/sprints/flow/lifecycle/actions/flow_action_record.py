"""`FlowActionRecord` — a ticket's lifecycle as rows: one `FlowActionRun` per action a step runs, queued together, then
started and finished one by one."""

from __future__ import annotations

from django.utils import timezone

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.models import FlowActionRun, FlowActionRunStatus, ProjectSession


class FlowActionRecord:
    def queue(self, actions: list[BaseAction], step: FlowStep, *, stage: str, moment: str) -> list[FlowActionRun]:
        return FlowActionRun.objects.bulk_create(
            FlowActionRun(
                task=step.task,
                stage=stage,
                moment=moment,
                from_status=step.source,
                to_status=step.target,
                action=type(action).__name__,
                kind=action.kind,
                summary=action.summary,
            )
            for action in actions
        )

    def start(self, run: FlowActionRun) -> None:
        run.status, run.started_at = FlowActionRunStatus.RUNNING, timezone.now()
        run.save(update_fields=['status', 'started_at', 'updated_at'])

    def finish(self, run: FlowActionRun, status: str, *, chat: ProjectSession | None = None) -> None:
        """`chat`, for an agent's run: the chat it started or works in."""
        run.status, run.finished_at, run.chat = status, timezone.now(), chat
        run.save(update_fields=['status', 'finished_at', 'chat', 'updated_at'])
