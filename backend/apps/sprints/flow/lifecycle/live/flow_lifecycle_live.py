"""`FlowLifecycleLive` — a Flow ticket's lifecycle, sent to the project's tabs on the sprint channel as it happens:
`flow_step` when a stage starts its actions for a move, with every run queued, and `flow_action` each time a run
starts or finishes, and `flow_draft` when the ticket's intent or spec is written or approved. A page loads the runs before (`GET /flow/tickets/{task_id}/lifecycle/`) and follows these."""

from __future__ import annotations

import logging
from collections.abc import Callable
from typing import Any

from django.db import transaction

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.models import FlowActionRun, FlowMoment, Task

logger = logging.getLogger(__name__)


class FlowLifecycleLive:
    def stepped(self, step: FlowStep, runs: list[FlowActionRun], *, moment: str) -> None:
        """Never raises: the rows are the record."""
        self._send(
            step.task,
            'flow_step',
            lambda serialize: {
                'stage': FlowMoment(moment).stage_of(step.source, step.target),
                'moment': moment,
                'from_status': step.source,
                'to_status': step.target,
                'runs': serialize(runs, many=True).data,
            },
        )

    def ran(self, step: FlowStep, run: FlowActionRun) -> None:
        self._send(step.task, 'flow_action', lambda serialize: {'run': serialize(run).data})

    def drafted(self, task: Task, part: str) -> None:
        """Sent once the change is saved: a page reads the ticket's drafts again."""
        transaction.on_commit(lambda: self._send(task, 'flow_draft', lambda _: {'part': part}))

    @staticmethod
    def _send(task: Task, action: str, payload: Callable[[type], dict[str, Any]]) -> None:
        """`payload` is built here, given the run serializer, so a failure building it is caught too."""
        from apps.realtime_v2 import RealtimeBus
        from apps.sprints.flow.serializers.flow_action_run_serializer import FlowActionRunSerializer

        try:
            data = payload(FlowActionRunSerializer)
            RealtimeBus.sprint.publish(task.sprint.project_id, action, task_id=str(task.pk), **data)
        except Exception:
            logger.warning('flow: could not send %s for ticket %s', action, task.pk, exc_info=True)
