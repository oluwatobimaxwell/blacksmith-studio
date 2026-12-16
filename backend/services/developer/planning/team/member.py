"""One person on the project, and who they are becoming.

Four facts, and each changes a different decision. The role says which
tickets are theirs at all. The level says how hard one may be. What
they are aiming to become says which of the tickets they *could* take
is the one worth giving them. The handle is how the plan names them
back — a plan that assigns work to "Ada" when two Adas are staffed has
assigned it to nobody.

Ours, not the app's: `ProjectMembership` carries all four under its own
names, and translating them here is what keeps this package free of
Django.
"""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['Member']


@dataclass(frozen=True, slots=True)
class Member:
    #: Stable, and what a planned task refers to. The app decides what
    #: it is — a membership id, a username — and maps it back.
    handle: str
    #: What to call them in a sentence.
    name: str
    #: Their discipline on this project. Reads as one of the ticket
    #: domains where it can, which is what lets a plan match them.
    role: str
    #: Where they are now, 1 to 5.
    level: int
    #: The senior they are working towards — a startup senior, a
    #: big-tech senior, a craft senior. Different people, wanting
    #: different work.
    becoming: str = ''

    def render(self) -> str:
        line = f'- {self.name} [{self.handle}] — {self.role}, level {self.level}'
        return f'{line}, working towards {self.becoming}' if self.becoming else line
