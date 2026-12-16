"""What a sprint is for, as a block of prose.

Three ways a sprint gets planned, and they differ in one bit: is the
brief given, or does the agent write it? An anchor carries that bit
and the text that goes with it, so the planner never branches on which
method it is running.

Everything an anchor holds arrives already rendered. This package owns
no models, so a brief is a string, a picked feature is the block the
app already renders for it, and a competency is the lines that describe
it — never a `Sprint`, a `Feature` or a curriculum row.
"""

from __future__ import annotations

from abc import ABC, abstractmethod

__all__ = ['Anchor']


class Anchor(ABC):
    @property
    @abstractmethod
    def writes_brief(self) -> bool:
        """True when the plan must return a `goal` and a `brief`
        because none exists yet."""

    @abstractmethod
    def render(self) -> str:
        """The block that says what this sprint is for."""
