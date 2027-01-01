"""`FlowActionRunner` — a stage's actions for one step. Their runs are written with the move, in its transaction
(`queue`), so a move that rolls back leaves none and one that commits always has them, in the order the moves took the
board's lock. Once it commits, the step is sent to the project's tabs and a worker job runs the ticket's queued runs
(`run_ticket`): one worker at a time per ticket, oldest first, so a move's leaving and entering actions never overlap
or swap. Each run is claimed once, so a job sent twice runs nothing twice; `recover` sends again what a lost job left
queued, and fails what a worker that died left running."""

from __future__ import annotations

import logging
from dataclasses import replace
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from apps.sprints.flow.lifecycle.actions.action_attempt import ActionAttempt
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.actions.flow_action_record import FlowActionRecord
from apps.sprints.flow.lifecycle.actions.run_still_due import RunStillDue
from apps.sprints.flow.lifecycle.live.flow_lifecycle_live import FlowLifecycleLive
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.models import FlowActionRun, FlowActionRunStatus, FlowMoment, TaskStatus

logger = logging.getLogger(__name__)


class FlowActionRunner:
    #: How long a run may wait queued before `recover` sends it again.
    STALE = timedelta(minutes=5)
    #: How long a run may stay running before `recover` takes its worker for dead and fails it.
    STUCK = timedelta(minutes=30)
    #: How long a job waits before trying again while another worker runs the ticket's actions.
    BUSY_RETRY_SECONDS = 5
    #: What the person reads when an action broke on our side; the exception goes to the log.

    def __init__(self) -> None:
        self.record, self.live = FlowActionRecord(), FlowLifecycleLive()

    def queue(self, actions: list[type[BaseAction]], step: FlowStep, *, moment: str) -> None:
        """Inside the move's transaction. `moment` (a `FlowMoment`): whether the ticket entered the stage whose actions
        these are, or left it. Leaving, the runs still waiting on an agent are told once the move commits, as an agent
        that moved the ticket itself may be done."""
        if moment == FlowMoment.LEFT:
            transaction.on_commit(lambda: self._moved(step), robust=True)
        from apps.sprints.flow.services.flow_settings_service import FlowSettingsService

        stage = FlowMoment(moment).stage_of(step.source, step.target)
        automatic = FlowSettingsService.is_automatic(step.task.sprint.project, stage)
        chosen = [
            action
            for action in (cls() for cls in actions)
            if action.on_automatic in (None, automatic) and action.applies(step)
        ]
        if not chosen:
            return
        runs = self.record.queue(chosen, step, moment=moment)
        # Robust: a failure here is logged, and the move's other after-commit work still runs.
        transaction.on_commit(lambda: self._committed(step, runs, moment), robust=True)

    def queue_again(self, run: FlowActionRun, action: BaseAction, *, note: str = '') -> None:
        """`action`, the run's, queued once more for the same step, as a failed run tried again or a stage started
        again does: picked up where it stopped, with `note` for its agent. Inside the caller's transaction, if it has
        one; sent to a worker once it commits."""
        step = replace(FlowStep.of_run(run), resumes=True, resume_note=note)
        self.queue([type(action)], step, moment=run.moment)

    def _committed(self, step: FlowStep, runs: list[FlowActionRun], moment: str) -> None:
        self.live.stepped(step, runs, moment=moment)
        logger.info(
            'Flow %s %s %s (%s → %s): %d actions.',
            step.task.code,
            moment,
            TaskStatus(FlowMoment(moment).stage_of(step.source, step.target)).label,
            TaskStatus(step.source).label,
            TaskStatus(step.target).label,
            len(runs),
        )
        self.dispatch(step.task.pk)

    @staticmethod
    def _moved(step: FlowStep) -> None:
        from apps.sprints.flow.lifecycle.actions.flow_agent_runs import FlowAgentRuns

        FlowAgentRuns().ticket_changed(step.task)

    @staticmethod
    def dispatch(task_id, *, countdown: int = 0) -> None:
        """Ask a worker to run the ticket's queued runs. Never raises: `recover` sends again what is left queued."""
        from apps.sprints.tasks import flow_run_actions

        try:
            if countdown:
                flow_run_actions.apply_async((str(task_id),), countdown=countdown)
            else:
                flow_run_actions.delay(str(task_id))
        except Exception:
            logger.warning('Flow: could not send the action runs of %s to a worker', task_id, exc_info=True)

    def run_ticket(self, task_id) -> None:
        """In the worker: the ticket's queued runs, oldest first, until none is left, while no other worker runs them.
        Busy, it tries again shortly: the other worker may have finished before this run was written."""
        # Imported here: the lock's package loads the developer services, which load this app's own.
        from apps.sprints.flow.lifecycle.actions.flow_ticket_actions_lock import FlowTicketActionsLock

        with FlowTicketActionsLock(task_id).held() as ours:
            if not ours:
                self.dispatch(task_id, countdown=self.BUSY_RETRY_SECONDS)
                return
            while (run := self._next_queued(task_id)) is not None:
                self._run_one(run)

    def _next_queued(self, task_id) -> FlowActionRun | None:
        """The oldest queued run not held: one that takes a turn waits while another run waits on its agent, and the
        waiting run's end sends the ticket's queue again. The rest pass it by, so stopping the teammate is never held
        behind an agent it would stop."""
        queued = FlowActionRun.queued(task_id).select_related('task__sprint__project').order_by('created_at')
        if not FlowActionRun.waiting_on_agent().filter(task_id=task_id).exists():
            return queued.first()
        return next((run for run in queued.iterator() if not self._takes_turn(run)), None)

    def _takes_turn(self, run: FlowActionRun) -> bool:
        action = self._action_of(run)
        return action is not None and action.takes_turn

    @classmethod
    def wake(cls, task_id) -> None:
        """A run on the ticket stopped waiting on its agent: its queue is sent again, when anything is left in it."""
        if FlowActionRun.queued(task_id).exists():
            cls.dispatch(task_id)

    def recover(self) -> int:
        """Fail every run left running past `STUCK`, its worker gone, settle every run waiting on an agent whose turn
        ended unseen, and send again every ticket with a run left queued past `STALE`, its job lost. Returns how many
        runs it did any of these to. A run waiting on its agent is never stuck: an agent may work for hours."""
        from apps.sprints.flow.lifecycle.actions.flow_agent_runs import FlowAgentRuns

        now = timezone.now()
        stuck = list(
            FlowActionRun.objects.filter(
                status=FlowActionRunStatus.RUNNING, chat__isnull=True, started_at__lt=now - self.STUCK
            ).select_related('task__sprint__project')
        )
        for run in stuck:
            logger.error('Flow %s: %s was left running; its worker is gone.', run.task.code, run.action)
            self.record.fail(run, message=FlowActionRecord.BROKE)
            self.live.ran(FlowStep.of_run(run), run)
        settled = FlowAgentRuns().settle_unseen(older_than=now - self.STALE)
        stale = list(
            FlowActionRun.objects.filter(
                status=FlowActionRunStatus.QUEUED, created_at__lt=now - self.STALE
            ).values_list('task_id', flat=True)
        )
        for task_id in set(stale):
            self.dispatch(task_id)
        return len(stuck) + settled + len(stale)

    def _run_one(self, run: FlowActionRun) -> None:
        if not self.record.claim(run):
            return
        step = FlowStep.of_run(run)
        self.live.ran(step, run)
        action = self._action_of(run)
        if action is None:
            logger.error('Flow %s: no action %s in %s.', run.task.code, run.action, run.stage)
            self.record.fail(run, message=FlowActionRecord.BROKE)
        elif late := RunStillDue.why_not(run, action):
            # Held while another run waited on its agent, the stage it was for is not as it was.
            self.record.finish(run, FlowActionRunStatus.DONE, message=late)
        else:
            logger.info('Flow %s: %s %s: %s', run.task.code, action.kind, run.action, action.summary)
            self._settle(run, action, step)
        self.live.ran(step, run)

    def _settle(self, run: FlowActionRun, action: BaseAction, step: FlowStep) -> None:
        result, failed = ActionAttempt.call(run, lambda: action.run(step))
        if result is None:
            self.record.fail(run, message=failed)
            return
        if result.waiting and result.chat is not None:
            self.record.wait(run, result)
            return
        status = FlowActionRunStatus.DONE if action.built else FlowActionRunStatus.NOT_BUILT
        self.record.finish(run, status, chat=result.chat, message=result.message)

    @staticmethod
    def _action_of(run: FlowActionRun) -> BaseAction | None:
        from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry

        return StageRegistry.action_of(run)
