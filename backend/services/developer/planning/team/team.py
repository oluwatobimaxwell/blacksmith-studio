"""Who the sprint is for, and what it is for them.

A project is somebody's training ground or somebody's work, and the
same three tickets are not the right plan for both. On an
apprenticeship the sprint has to teach — a ticket nobody learns from is
a wasted fortnight even if it ships. On a professional project the work
is the point, and a ticket chosen to teach rather than to ship is
somebody's time taken.

`ProjectMode` already draws that line, and says in as many words that
it is "the column the next teaching feature should hang off rather than
growing a switch of its own". This is that.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from services.developer.planning.team.member import Member

__all__ = ['Team']


@dataclass(frozen=True, slots=True)
class Team:
    members: tuple[Member, ...] = ()
    #: True when the project exists to teach. The app reads it off
    #: `ProjectMode`.
    is_apprenticeship: bool = True

    #: The team as the reader sees it, when one person is the team.
    solo: bool = field(init=False, default=False)

    def __post_init__(self) -> None:
        object.__setattr__(self, 'solo', len(self.members) == 1)

    @property
    def is_staffed(self) -> bool:
        return bool(self.members)

    def render(self) -> str:
        return '\n'.join(member.render() for member in self.members)
