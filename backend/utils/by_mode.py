"""`ByMode` — one value per project mode, side by side."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Generic, TypeVar

__all__ = ['ByMode', 'DEFAULT_MODE']

T = TypeVar('T')

#: What a surface with no project in scope gets: the default it had before modes.
DEFAULT_MODE = 'apprenticeship'


@dataclass(frozen=True)
class ByMode(Generic[T]):
    """What an agent says differently on a training ground and on the job.

    Fields are named for `ProjectMode`'s values, so a third mode is a
    new field here, and every pair that has not said what it means
    there fails where it is read rather than borrowing another mode's
    words. Plain strings in, so packages that know no models can use it."""

    apprenticeship: T
    professional: T

    def of(self, mode: str) -> T:
        return getattr(self, mode)

    def for_project(self, project: Any) -> T:
        return self.of(self.mode_of(project))

    @staticmethod
    def mode_of(project: Any) -> str:
        """The project's mode, or the default when there is no project."""
        return project.mode if project is not None else DEFAULT_MODE
