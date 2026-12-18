"""`StepChoice`: a choice made in a setup step, held in one of its values, and what each option needs besides the
step's own values."""

from __future__ import annotations

from dataclasses import dataclass, field

__all__ = ['StepChoice']

NOT_PICKED = 'Pick one.'


@dataclass(frozen=True)
class StepChoice:
    name: str
    #: Each option, by value, with the values it needs.
    needs: dict[str, tuple[str, ...]] = field(default_factory=dict)

    def needed(self, picked: str) -> tuple[str, ...]:
        return (self.name, *self.needs.get(picked, ()))

    @property
    def any_needed(self) -> frozenset[str]:
        """Every value some option needs, for the form to mark."""
        return frozenset((self.name, *(name for names in self.needs.values() for name in names)))

    def refusal(self, picked: str) -> dict[str, str]:
        return {} if picked in self.needs else {self.name: NOT_PICKED}
