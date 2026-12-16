"""`WorkspaceDisciplines` — the disciplines one workspace has: the built-in ones, then its own, with those it hides marked."""

from __future__ import annotations

from apps.organizations.disciplines.built_in_disciplines import BUILT_IN_DISCIPLINES
from apps.organizations.disciplines.discipline import Discipline

__all__ = ['WorkspaceDisciplines']


class WorkspaceDisciplines:
    def __init__(self, custom: tuple[Discipline, ...] = (), hidden: frozenset[str] = frozenset()) -> None:
        self._all = BUILT_IN_DISCIPLINES + custom
        self._by_key = {discipline.key: discipline for discipline in self._all}
        self.hidden = hidden

    def all(self) -> tuple[Discipline, ...]:
        """Every discipline, hidden ones too, as a held discipline keeps its name after the workspace stops offering it."""
        return self._all

    def offered(self) -> tuple[Discipline, ...]:
        """The disciplines somebody may pick, in order."""
        return tuple(discipline for discipline in self._all if discipline.key not in self.hidden)

    def get(self, key: str) -> Discipline | None:
        return self._by_key.get(key)

    def offers(self, key: str) -> bool:
        return key in self._by_key and key not in self.hidden
