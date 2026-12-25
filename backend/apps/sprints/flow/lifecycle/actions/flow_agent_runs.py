"""`FlowAgentRuns` — a stage action that waits on its agent, finished as the agent's turn ends: done when it wrote
something or found nothing to change, failed otherwise, with the turn's own message."""

from __future__ import annotations

import logging
from datetime import datetime

from apps.sprints.flow.lifecycle.actions.action_attempt import ActionAttempt
from apps.sprints.flow.lifecycle.actions.flow_action_record import FlowActionRecord
from apps.sprints.flow.lifecycle.live.flow_lifecycle_live import FlowLifecycleLive
from apps.sprints.flow.lifecycle.moves.flow_move import FlowMove
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.models import FlowActionRun, FlowActionRunStatus, TaskRun, TaskRunState

logger = logging.getLogger(__name__)

#: The turn's states a waiting action counts as its work done.
DONE_STATES = (TaskRunState.SUCCEEDED, TaskRunState.NO_CHANGE)


class FlowAgentRuns:
    def __init__(self) -> None:
        self.record, self.live = FlowActionRecord(), FlowLifecycleLive()

    @staticmethod
    def waiting_on(chat_id) -> 'list[FlowActionRun]':
        return list(
            FlowActionRun.objects.filter(status=FlowActionRunStatus.RUNNING, chat_id=chat_id).select_related(
                'task__sprint__project'
            )
        )

    def ended(self, turn: TaskRun) -> None:
        """A chat's turn ended: each action waiting on that chat finishes as the turn did. Never raises: the turn's
        end is the agent's record, and `settle_unseen` makes up a finish missed here."""
        if turn.session_id is None:
            return
        try:
            for run in self.waiting_on(turn.session_id):
                self._finish(run, turn)
        except Exception:
            logger.exception('flow: could not finish the actions waiting on chat %s', turn.session_id)

    def settle_unseen(self, *, older_than: datetime) -> int:
        from apps.sprints.services.runs.task_run_service import TaskRunService

        """Finish each action waiting on a chat with no turn under way, as its latest turn ended: a turn that ended
        before its action began to wait, or whose end was missed. Returns how many it finished."""
        waiting = FlowActionRun.objects.filter(
            status=FlowActionRunStatus.RUNNING, chat__isnull=False, updated_at__lt=older_than
        ).select_related('task__sprint__project', 'chat')
        settled = 0
        for run in waiting:
            if TaskRunService.live_run_for(run.chat) is not None:
                continue
            latest = TaskRun.objects.filter(session_id=run.chat_id).order_by('-created_at').first()
            if latest is not None:
                self._finish(run, latest)
                settled += 1
        return settled

    def _finish(self, run: FlowActionRun, turn: TaskRun) -> None:
        step = FlowStep(FlowMove(run.task), run.from_status, run.to_status)
        if turn.state in DONE_STATES:
            status, message = self._after(run, step)
        else:
            status, message = FlowActionRunStatus.FAILED, turn.message or 'The agent stopped before it finished.'
        self.record.finish(run, status, message=message)
        self.live.ran(step, run)

    @staticmethod
    def _after(run: FlowActionRun, step: FlowStep) -> tuple[str, str]:
        """What the run's action does once its agent is done, as the run's status and message."""
        from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry

        action = StageRegistry.action_of(run)
        if action is None:
            return FlowActionRunStatus.DONE, ''
        said, failed = ActionAttempt.call(run, lambda: action.agent_done(step))
        return (FlowActionRunStatus.DONE, said) if said is not None else (FlowActionRunStatus.FAILED, failed)
