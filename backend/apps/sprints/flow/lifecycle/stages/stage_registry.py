"""`StageRegistry` — Flow's stage classes, one per status that has rules or actions. A status with none (Backlog,
Draft, Cancelled) takes every ticket and runs nothing."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.stages.base_stage import BaseStage


class StageRegistry:
    _stages: dict[str, BaseStage] = {}

    @classmethod
    def register(cls, stage_class: type[BaseStage]) -> type[BaseStage]:
        """Used as a decorator on each stage class."""
        cls._stages[stage_class.status] = stage_class()
        return stage_class

    @classmethod
    def of(cls, status: str) -> BaseStage | None:
        return cls._stages.get(status)

    @classmethod
    def action_of(cls, run) -> BaseAction | None:
        """The action a `FlowActionRun` is a run of, or None when its stage no longer lists it."""
        stage = cls.of(run.stage)
        return stage.action_named(run.moment, run.action) if stage is not None else None

    @classmethod
    def check(cls, step: FlowStep) -> None:
        stage = cls.of(step.target)
        if stage is not None:
            stage.check(step)

    @classmethod
    def ready(cls, step: FlowStep) -> bool:
        stage = cls.of(step.target)
        return stage is None or stage.ready(step)

    @classmethod
    def left(cls, step: FlowStep) -> None:
        stage = cls.of(step.source)
        if stage is not None:
            stage.left(step)

    @classmethod
    def entered(cls, step: FlowStep) -> None:
        stage = cls.of(step.target)
        if stage is not None:
            stage.entered(step)
