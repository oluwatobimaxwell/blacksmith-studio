"""`FlowActionRunner` — a stage's actions for one step. Their runs are written with the move, in its transaction
(`queue`), so a move that rolls back leaves none and one that commits always has them, in the order the moves took the
board's lock. Once it commits, the step is sent to the project's tabs and a worker job runs them (`run`): each run is
claimed once, so a job sent twice runs nothing twice, and `recover` sends again what a lost job left queued."""

from __future__ import annotations

import logging
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.actions.flow_action_record import FlowActionRecord
from apps.sprints.flow.lifecycle.live.flow_lifecycle_live import FlowLifecycleLive
from apps.sprints.flow.lifecycle.moves.flow_move import FlowMove
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.models import FlowActionRun, FlowActionRunStatus, FlowMoment, TaskStatus

logger = logging.getLogger(__name__)


class FlowActionRunner:
    #: How long a run may wait queued before `recover` sends it again.
    STALE = timedelta(minutes=5)

    def __init__(self) -> None:
        self.record, self.live = FlowActionRecord(), FlowLifecycleLive()

    def queue(self, actions: list[type[BaseAction]], step: FlowStep, *, moment: str) -> None:
        """Inside the move's transaction. `moment` (a `FlowMoment`): whether the ticket entered the stage whose actions
        these are, or left it."""
        chosen = [action for action in (cls() for cls in actions) if action.applies(step)]
        if not chosen:
            return
        runs = self.record.queue(chosen, step, moment=moment)
        # Robust: a failure here is logged, and the move's other after-commit work still runs.
        transaction.on_commit(lambda: self._committed(step, runs, moment), robust=True)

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
        self.dispatch([run.pk for run in runs])

    @staticmethod
    def dispatch(run_ids: list) -> None:
        """Ask a worker to run them. Never raises: `recover` sends again what is left queued."""
        from apps.sprints.tasks import flow_run_actions

        try:
            flow_run_actions.delay([str(pk) for pk in run_ids])
        except Exception:
            logger.warning('Flow: could not send %d action runs to a worker', len(run_ids), exc_info=True)

    def run(self, run_ids: list) -> None:
        """In the worker: each run still queued, in the order it was written."""
        runs = FlowActionRun.objects.filter(pk__in=run_ids, status=FlowActionRunStatus.QUEUED).select_related(
            'task__sprint__project'
        )
        for run in runs.order_by('created_at'):
            self._run_one(run)

    def recover(self) -> int:
        """Send again every run left queued past `STALE`: its job was lost. Returns how many."""
        stale = list(
            FlowActionRun.objects.filter(
                status=FlowActionRunStatus.QUEUED, created_at__lt=timezone.now() - self.STALE
            ).values_list('pk', flat=True)
        )
        if stale:
            self.dispatch(stale)
        return len(stale)

    def _run_one(self, run: FlowActionRun) -> None:
        if not self.record.claim(run):
            return
        step = FlowStep(FlowMove(run.task), run.from_status, run.to_status)
        self.live.ran(step, run)
        action = self._action_of(run)
        chat = None
        status = FlowActionRunStatus.FAILED
        if action is None:
            logger.error('Flow %s: no action %s in %s.', run.task.code, run.action, run.stage)
        else:
            logger.info('Flow %s: %s %s: %s', run.task.code, action.kind, run.action, action.summary)
            try:
                chat = action.run(step)
                status = FlowActionRunStatus.DONE if action.built else FlowActionRunStatus.NOT_BUILT
            except Exception:
                logger.exception('Flow %s: %s failed.', run.task.code, run.action)
        self.record.finish(run, status, chat=chat)
        self.live.ran(step, run)

    @staticmethod
    def _action_of(run: FlowActionRun) -> BaseAction | None:
        from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry

        stage = StageRegistry.of(run.stage)
        return stage.action_named(run.moment, run.action) if stage is not None else None
