"""`FlowActionRecord.fail` hands every failed run here (`FailedStageRun`). An agent's part of an automatic stage that
failed while it is still the ticket's (`StageAgentPart`) never leaves the ticket parked with no one told. A part that
stopped on our side or on its machine is tried again, twice in a row at most. Any other failure, and one still failing
after that, hands the ticket to its owner, saying why, and they unblock it to start the stage again
(`StageRestart`)."""

from __future__ import annotations

import logging

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.actions.flow_action_record import FlowActionRecord
from apps.sprints.flow.lifecycle.actions.stage_agent_part import StageAgentPart
from apps.sprints.flow.lifecycle.work.ticket_workspace import UNBLOCK, TicketWorkspace
from apps.sprints.models import FlowActionRun, FlowActionRunStatus, TaskRun

logger = logging.getLogger(__name__)


class FailedStageRun:
    #: How many times in a row a part that failed on our side is tried again before its ticket goes back.
    RETRIES = 2

    def after(self, run: FlowActionRun) -> None:
        """Never raises: the run's failure is recorded already, and this only decides what happens to its ticket."""
        try:
            self._after(run)
        except Exception:
            logger.exception('Flow %s: could not deal with the failed run %s.', run.task.code, run.action)

    def _after(self, run: FlowActionRun) -> None:
        from apps.sprints.flow.lifecycle.actions.flow_action_runner import FlowActionRunner

        action = StageAgentPart.of(run)
        if action is None:
            return
        if self._on_our_side(run, action) and self._retries_left(run):
            logger.info('Flow %s: %s failed on our side; trying it again.', run.task.code, run.action)
            FlowActionRunner().queue_again(run, action)
            return
        TicketWorkspace.hand_back(run.task, action.agent_slug(), f'{run.message} {UNBLOCK}')

    @staticmethod
    def _on_our_side(run: FlowActionRun, action: BaseAction) -> bool:
        """It broke on an error of ours, or its agent's turn was ended for its machine or its worker."""
        if run.message == FlowActionRecord.BROKE:
            return True
        if run.chat_id is None or run.started_at is None:
            return False
        return (
            TaskRun.objects.filter(
                session_id=run.chat_id, agent_slug=action.agent_slug(), created_at__gte=run.started_at
            )
            .exclude(stop_reason='')
            .exists()
        )

    def _retries_left(self, run: FlowActionRun) -> bool:
        """Whether the part has failed no more than `RETRIES` times in a row, this time included."""
        latest = list(
            FlowActionRun.objects.filter(task_id=run.task_id, action=run.action, moment=run.moment)
            .order_by('-created_at')
            .values_list('status', flat=True)[: self.RETRIES + 1]
        )
        return len(latest) <= self.RETRIES or any(status != FlowActionRunStatus.FAILED for status in latest)
