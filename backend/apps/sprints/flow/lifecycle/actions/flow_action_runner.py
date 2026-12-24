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
from apps.sprints.models import FlowActionRun, FlowActionRunStatus, TaskStatus

logger = logging.getLogger(__name__)


class FlowActionRunner:
    def after_commit(self, actions: list[type[BaseAction]], step: FlowStep, *, stage: str, moment: str) -> None:
        """`stage` is the one whose actions these are; `moment` (a `FlowMoment`) whether the ticket entered or left."""
        chosen = [action for action in (cls() for cls in actions) if action.applies(step)]
        if chosen:
            # Robust: a failure here is logged, and the move's other after-commit work still runs.
            transaction.on_commit(lambda: self.run(chosen, step, stage=stage, moment=moment), robust=True)

    def run(self, actions: list[BaseAction], step: FlowStep, *, stage: str, moment: str) -> None:
        record, live = FlowActionRecord(), FlowLifecycleLive()
        runs = record.queue(actions, step, stage=stage, moment=moment)
        live.stepped(step, runs, stage=stage, moment=moment)
        logger.info(
            'Flow %s %s %s (%s → %s): %d actions.',
            step.task.code,
            moment,
            TaskStatus(stage).label,
            TaskStatus(step.source).label,
            TaskStatus(step.target).label,
            len(actions),
        )
        for action, run in zip(actions, runs):
            self._run_one(action, run, step, record=record, live=live)

    @staticmethod
    def _run_one(
        action: BaseAction, run: FlowActionRun, step: FlowStep, *, record: FlowActionRecord, live: FlowLifecycleLive
    ) -> None:
        logger.info('Flow %s: %s %s: %s', step.task.code, action.kind, run.action, action.summary)
        record.start(run)
        live.ran(step, run)
        chat = None
        try:
            chat = action.run(step)
            status = FlowActionRunStatus.DONE if action.built else FlowActionRunStatus.NOT_BUILT
        except Exception:
            logger.exception('Flow %s: %s failed.', step.task.code, run.action)
            status = FlowActionRunStatus.FAILED
        record.finish(run, status, chat=chat)
        live.ran(step, run)
