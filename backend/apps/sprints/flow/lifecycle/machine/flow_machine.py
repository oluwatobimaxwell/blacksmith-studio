"""`FlowMachine` — Flow as a state machine (python-statemachine): a state per status a Flow ticket may take, and a move
into each from any other. Every move runs the rules of the stage it enters, then the leaving and entering actions of
the stages it crosses (`StageRegistry`). It sets `task.status` and saves nothing: `FlowMover` does."""

from __future__ import annotations

from statemachine import State, StateMachine

from apps.sprints.flow.lifecycle.moves.flow_move import FlowMove
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
from apps.sprints.models import Task, TaskStatus


class FlowMachine(StateMachine):
    backlog = State(value=TaskStatus.BACKLOG.value, initial=True)
    plan = State(value=TaskStatus.PLAN.value)
    specs = State(value=TaskStatus.SPECS.value)
    build = State(value=TaskStatus.BUILD.value)
    review = State(value=TaskStatus.REVIEW.value)
    test = State(value=TaskStatus.TEST.value)
    deploy = State(value=TaskStatus.DEPLOY.value)
    done = State(value=TaskStatus.DONE.value)
    maintain = State(value=TaskStatus.MAINTAIN.value)
    draft = State(value=TaskStatus.DRAFT.value)
    cancelled = State(value=TaskStatus.CANCELLED.value)

    to_backlog = backlog.from_.any(validators='check_rules')
    to_plan = plan.from_.any(validators='check_rules')
    to_specs = specs.from_.any(validators='check_rules')
    to_build = build.from_.any(validators='check_rules')
    to_review = review.from_.any(validators='check_rules')
    to_test = test.from_.any(validators='check_rules')
    to_deploy = deploy.from_.any(validators='check_rules')
    to_done = done.from_.any(validators='check_rules')
    to_maintain = maintain.from_.any(validators='check_rules')
    to_draft = draft.from_.any(validators='check_rules')
    to_cancelled = cancelled.from_.any(validators='check_rules')

    def __init__(self, task: Task) -> None:
        super().__init__(task, state_field='status')

    @classmethod
    def takes(cls, status: str) -> bool:
        from apps.sprints.flow.services.flow_stages import FlowStages

        return status in FlowStages.ON_FLOW

    @staticmethod
    def arrive(move: FlowMove, status: str) -> None:
        """A ticket in a status Flow has no state for, as a switch to Flow leaves one on an archived sprint, arrives in
        `status`: the stage's rules and entering actions run as for any move, and there is no stage to leave."""
        step = FlowStep(move, move.task.status, status)
        StageRegistry.check(step)
        move.task.status = status
        StageRegistry.entered(step)

    def go(self, move: FlowMove, status: str) -> None:
        """The move into `status`: raises the first rule's refusal, else sets the ticket's status."""
        self.send(f'to_{status}', move=move)

    def check_rules(self, move: FlowMove, source: State, target: State) -> None:
        StageRegistry.check(FlowStep(move, source.value, target.value))

    def on_exit_state(self, source: State, target: State, move: FlowMove | None = None) -> None:
        if move is not None:
            StageRegistry.left(FlowStep(move, source.value, target.value))

    def on_enter_state(self, source: State, target: State, move: FlowMove | None = None) -> None:
        if move is not None:
            StageRegistry.entered(FlowStep(move, source.value, target.value))
