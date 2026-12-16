"""The whole answer, and the contract that gets it.

Passed to the agent as a JSON schema, which the CLI enforces before
the answer reaches us — so this is a contract, not a parser. What is
left to validate is the pair of things a schema cannot say: that a
plan asked to write a brief actually wrote one, and that the tickets
are ordered.

`goal` and `brief` are optional because that is the only difference
between the three ways a sprint gets planned. Given a brief, the
planner returns none and the app keeps what it had; asked to plan
alone, it returns both. One schema, one call, one code path.
"""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, field_validator, model_validator

from services.developer.planning.plan.evidence import Evidence
from services.developer.planning.plan.task import PlannedTask

__all__ = ['SprintPlan']


class SprintPlan(BaseModel):
    model_config = ConfigDict(extra='ignore', frozen=True)

    #: Present only when the planner was asked to write the brief.
    goal: str = ''
    brief: str = ''

    tasks: list[PlannedTask]
    #: The files that shaped the plan. Never persisted on a ticket.
    evidence: list[Evidence] = []

    @field_validator('tasks')
    @classmethod
    def _at_least_one(cls, value: list[PlannedTask]) -> list[PlannedTask]:
        if not value:
            raise ValueError('a plan with no tasks is not a plan')
        return value

    @model_validator(mode='after')
    def _ordered(self) -> 'SprintPlan':
        """Sequence is part of the answer, so it cannot be left to the
        order a list happened to arrive in. A plan that set no orders
        gets the one it was written in; a plan that set them keeps
        them."""
        if all(task.order == 0 for task in self.tasks):
            object.__setattr__(self, 'tasks', [
                task.model_copy(update={'order': index})
                for index, task in enumerate(self.tasks)
            ])
        return self

    @property
    def writes_brief(self) -> bool:
        return bool(self.brief.strip())

    @classmethod
    def schema_for(
        cls, *, min_tasks: int, max_tasks: int, writes_brief: bool = True,
    ) -> dict[str, Any]:
        """The schema the agent is held to, with the task count the
        caller asked for. Bounded here rather than in the prompt: a
        model talked out of a ninth ticket still writes one sometimes,
        and the CLI refusing it costs nothing.

        A run that was given a brief has no `goal` or `brief` to
        return at all, so the fields are not in its schema. Said in
        the contract rather than the prompt: a brief the agent was
        told not to write, and wrote anyway, used to reach the writer
        and be stamped over the agreed one."""
        schema = cls.model_json_schema()
        tasks = schema['properties']['tasks']
        tasks['minItems'] = min_tasks
        tasks['maxItems'] = max_tasks
        if not writes_brief:
            for field in ('goal', 'brief'):
                schema['properties'].pop(field, None)
        return schema
