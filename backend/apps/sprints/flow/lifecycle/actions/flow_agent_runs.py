"""`FlowAgentRuns` — a stage action that waits on its agent, settled as the agent's turn ends: the action says, through
`turn_ended`, whether the run is done, failed, or waits on another turn; an action done once its agent replied settles
as the reply ends, its session staying open. A run waiting out a turn not its own runs its action again instead. A stage
agent's part ended, the run waits once more while the chat's own agent tells the person how (`CoordinatorReport`)."""

from __future__ import annotations

import logging
from datetime import datetime

from django.db.models import Q

from apps.sprints.flow.lifecycle.actions.action_attempt import ActionAttempt
from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.flow_action_record import FlowActionRecord
from apps.sprints.flow.lifecycle.live.flow_lifecycle_live import FlowLifecycleLive
from apps.sprints.flow.lifecycle.moves.flow_move import FlowMove
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.work.coordinator_report import CoordinatorReport
from apps.sprints.models import FlowActionRun, FlowActionRunStatus, FlowMoment, Task, TaskRun, TaskStatus
from apps.sprints.models.task_run import LIVE_RUN_STATES

logger = logging.getLogger(__name__)


class FlowAgentRuns:
    def __init__(self) -> None:
        self.record, self.live = FlowActionRecord(), FlowLifecycleLive()

    @staticmethod
    def waiting_on(turn: TaskRun) -> 'list[FlowActionRun]':
        """The runs waiting for this turn: those that saw it under way, or, with none seen, any turn in its chat."""
        return list(
            FlowActionRun.objects.filter(status=FlowActionRunStatus.RUNNING)
            .filter(Q(turn=turn) | Q(turn__isnull=True, chat_id=turn.session_id))
            .select_related('task__sprint__project')
        )

    def ended(self, turn: TaskRun) -> None:
        """A chat's turn ended: each action waiting for it settles. Never raises: the turn's end is the agent's
        record, and `settle_unseen` makes up a settle missed here."""
        if turn.session_id is None:
            return
        try:
            for run in self.waiting_on(turn):
                self._finish(run, turn)
        except Exception:
            logger.exception('flow: could not finish the actions waiting on chat %s', turn.session_id)

    def settle_unseen(self, *, older_than: datetime) -> int:
        """Settle each action whose turn ended unseen: the turn it waits for, or with none seen, its chat's latest
        once no turn is under way there. Returns how many it settled."""
        from apps.sprints.services.runs.task_run_service import TaskRunService

        waiting = FlowActionRun.objects.filter(
            status=FlowActionRunStatus.RUNNING, chat__isnull=False, updated_at__lt=older_than
        ).select_related('task__sprint__project', 'chat', 'turn')
        settled = 0
        for run in waiting:
            if run.turn is not None:
                ended = run.turn if run.turn.state not in LIVE_RUN_STATES else None
            elif TaskRunService.live_run_for(run.chat) is None:
                ended = TaskRun.objects.filter(session_id=run.chat_id).order_by('-created_at').first()
            else:
                ended = None
            if ended is not None:
                self._finish(run, ended)
                settled += 1
        return settled

    def replied(self, turn: TaskRun) -> None:
        """A chat's reply ended, its session open for the next message: each run waiting on that turn whose action is
        done once its agent replied ends now. A run waiting out the session (`waits_out`) runs its action again, which
        asks the session, only waiting now, to end. Never raises: the reply is the agent's record."""
        if turn.session_id is None:
            return
        try:
            for run in self.waiting_on(turn):
                if run.waits_out or run.report_status:
                    self._finish(run, turn)
                else:
                    self._settle_if(run, lambda action, step: action.replied(step, turn))
        except Exception:
            logger.exception('flow: could not settle the actions waiting on chat %s', turn.session_id)

    def ticket_changed(self, task: Task) -> None:
        """Something was written on the ticket: each of its waiting runs that the change settles ends now, without
        waiting for its turn to end. Never raises: the write is the person's or the agent's, not Flow's."""
        try:
            waiting = FlowActionRun.objects.filter(
                task=task, status=FlowActionRunStatus.RUNNING, chat__isnull=False, report_status=''
            )
            for run in waiting.select_related('task__sprint__project'):
                self._settle_if(run, lambda action, step: action.ticket_changed(step))
        except Exception:
            logger.exception('flow: could not settle the actions waiting on ticket %s', task.pk)

    def _settle_if(self, run: FlowActionRun, ask) -> None:
        """The run settles when its action, asked through `ask(action, step)`, gives its end or fails; None keeps it
        waiting."""
        from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry

        action = StageRegistry.action_of(run)
        if action is None:
            return
        step = self._step(run)
        result, failed = ActionAttempt.call(run, lambda: ask(action, step))
        if result is not None or failed:
            self._settle(run, step, result, failed)

    def _finish(self, run: FlowActionRun, turn: TaskRun) -> None:
        from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry

        step = self._step(run)
        if run.report_status:
            self._reported(run, step)
            return
        action = StageRegistry.action_of(run)
        if action is None:
            self.record.finish(run, FlowActionRunStatus.DONE)
            self.live.ran(step, run)
            return
        if run.waits_out and self._left_first(run):
            message = f'The ticket left {TaskStatus(run.to_status).label} before this could start.'
            self.record.finish(run, FlowActionRunStatus.DONE, message=message)
            self.live.ran(step, run)
            return
        settle = (lambda: action.run(step)) if run.waits_out else (lambda: action.turn_ended(step, turn))
        result, failed = ActionAttempt.call(run, settle)
        self._settle(run, step, result, failed)

    @staticmethod
    def _left_first(run: FlowActionRun) -> bool:
        """Whether the ticket has already left the stage this run's action was waiting to start in."""
        run.task.refresh_from_db(fields=['status'])
        return run.moment == FlowMoment.ENTERED and run.task.status != run.to_status

    @staticmethod
    def _step(run: FlowActionRun) -> FlowStep:
        return FlowStep(FlowMove(run.task), run.from_status, run.to_status)

    def _settle(self, run: FlowActionRun, step: FlowStep, result: ActionResult | None, failed: str) -> None:
        if result is not None and result.waiting and result.chat is not None:
            self.record.wait(run, result)
        else:
            status = FlowActionRunStatus.FAILED if result is None else FlowActionRunStatus.DONE
            message = failed if result is None else result.message
            if result is not None and result.chat is not None:
                run.chat = result.chat
            if not (CoordinatorReport().applies(run) and self._tell(run, status, message)):
                self.record.finish(run, status, message=message)
        self.live.ran(step, run)

    def _tell(self, run: FlowActionRun, status: str, message: str) -> bool:
        """The chat's own agent asked to say how the part ended, the run waiting while it does. False when it could not
        be asked, such as with no credit left for its reply: the run finishes without it."""
        try:
            asked = CoordinatorReport().ask(run, message)
        except Exception:
            logger.warning('flow: could not ask chat %s to report on run %s', run.chat_id, run.pk, exc_info=True)
            return False
        if run.report_status:
            self.record.wait(run, asked)
        else:
            self.record.reporting(run, status, asked)
        return True

    def _reported(self, run: FlowActionRun, step: FlowStep) -> None:
        """The chat's own agent has said how the part ended: the run finishes as the part did. Waiting out the stage
        agent's session still, it is asked again now that the session has ended."""
        if not (run.waits_out and self._tell(run, run.report_status, run.message)):
            self.record.finish(run, run.report_status, message=run.message)
        self.live.ran(step, run)
