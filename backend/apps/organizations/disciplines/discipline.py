"""`Discipline` — what somebody does on a project: an engineering discipline, or any other kind of work."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['Discipline']


@dataclass(frozen=True)
class Discipline:
    key: str
    label: str
    #: The engineering focus the discipline sets; '' for a discipline whose work is not the code.
    focus: str = ''
    description: str = ''
    #: Made by the workspace's admins rather than built in.
    is_custom: bool = False

    @property
    def writes_code(self) -> bool:
        return bool(self.focus)
