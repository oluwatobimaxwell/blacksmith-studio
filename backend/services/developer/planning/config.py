"""The knobs a planning run has.

Few, and each is a fact the run cannot work out for itself: how many
tickets a sprint of this length should hold, and how many steps the
agent may spend getting there.

The turn budget is stated rather than inherited. The sidecar's own
ceiling is sized against reviews, which its config records as taking
about twenty of thirty-two — and planning has to explore *and* emit
several complete briefs, so the failure mode is a plan truncated
mid-ticket rather than a review that stops early. A prototype against
a real monorepo used fourteen for a brief and three tickets, so the
default is headroom over a measurement, not a guess.
"""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['PlanConfig']


@dataclass(frozen=True)
class PlanConfig:
    #: A fortnight's work for one apprentice. Fewer than three is not
    #: a sprint; more than twelve is a backlog.
    min_tasks: int = 3
    max_tasks: int = 12

    #: Said in the prompt as well as enforced by the CLI, because a
    #: budget nobody is told about is a guillotine.
    turns: int = 24

    @classmethod
    def one_ticket(cls) -> 'PlanConfig':
        """A single ticket, against a brief that already exists. The
        run still reads the repository — that is the point — but has
        no brief to write and one ticket to emit, so the budget is
        roughly what a sprint pass spends before it starts writing."""
        return cls(min_tasks=1, max_tasks=1, turns=12)

    @property
    def is_one_ticket(self) -> bool:
        return self.min_tasks == self.max_tasks == 1

    def task_count(self) -> str:
        """How the range reads in a sentence."""
        if self.min_tasks == self.max_tasks:
            return f'exactly {self.min_tasks}'
        return f'between {self.min_tasks} and {self.max_tasks}'
