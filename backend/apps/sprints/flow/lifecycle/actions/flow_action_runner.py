"""`FlowActionRunner` — runs a stage's actions for one step once its move commits. Each run is recorded
(`FlowActionRecord`), sent to the project's tabs (`FlowLifecycleLive`) and said in the log. One that fails is marked
failed and the rest still run: the move is saved already."""

from __future__ import annotations

import logging

from django.db import transaction

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.actions.flow_action_record import FlowActionRecord
from apps.sprints.flow.lifecycle.live.flow_lifecycle_live import FlowLifecycleLive
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.models import FlowActionRun, FlowActionRunStatus, FlowMoment, TaskStatus

logger = logging.getLogger(__name__)


class FlowActionRunner:
    def __init__(self) -> None:
        self.record, self.live = FlowActionRecord(), FlowLifecycleLive()

    def after_commit(self, actions: list[type[BaseAction]], step: FlowStep, *, moment: str) -> None:
        """`moment` (a `FlowMoment`): whether the ticket entered the stage whose actions these are, or left it."""
        chosen = [action for action in (cls() for cls in actions) if action.applies(step)]
        if chosen:
            # Robust: a failure here is logged, and the move's other after-commit work still runs.
            transaction.on_commit(lambda: self.run(chosen, step, moment=moment), robust=True)

    def run(self, actions: list[BaseAction], step: FlowStep, *, moment: str) -> None:
        runs = self.record.queue(actions, step, moment=moment)
        self.live.stepped(step, runs, moment=moment)
        logger.info(
            'Flow %s %s %s (%s → %s): %d actions.',
            step.task.code,
            moment,
            TaskStatus(FlowMoment(moment).stage_of(step.source, step.target)).label,
            TaskStatus(step.source).label,
            TaskStatus(step.target).label,
            len(actions),
        )
        for action, run in zip(actions, runs):
            self._run_one(action, run, step)

    def _run_one(self, action: BaseAction, run: FlowActionRun, step: FlowStep) -> None:
        logger.info('Flow %s: %s %s: %s', step.task.code, action.kind, run.action, action.summary)
        self.record.start(run)
        self.live.ran(step, run)
        chat = None
        try:
            chat = action.run(step)
            status = FlowActionRunStatus.DONE if action.built else FlowActionRunStatus.NOT_BUILT
        except Exception:
            logger.exception('Flow %s: %s failed.', step.task.code, run.action)
            status = FlowActionRunStatus.FAILED
        self.record.finish(run, status, chat=chat)
        self.live.ran(step, run)
