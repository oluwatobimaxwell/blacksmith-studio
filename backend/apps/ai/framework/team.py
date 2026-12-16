"""Sub-team registry.

Every agent belongs to exactly one sub-team. Used by the FE intro
walkthrough (one step per sub-team), the channel router (potential
future use — "the engineering folks would know this better"), and
any UI that wants to render the roster grouped.

`Team` is a small enum keyed by stable id. The metadata
(`TeamMeta`) is the source of truth for label, description, and
display order — `__init_subclass__` on `BaseAgent` validates that
every agent declares a team.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum


@dataclass(frozen=True)
class TeamMeta:
    id: str
    """Stable identifier used over the API + as a dict key."""

    label: str
    """Full name shown in headers — 'Product & design'."""

    short_label: str
    """Compact form for badges / pills — 'Product'."""

    description: str
    """One-line lede shown under the team heading."""

    order: int
    """Sort order for surfaces that render teams in a sequence."""


class Team(Enum):
    """The sub-teams every agent belongs to. The values are the
    `TeamMeta` records so callers get label/description directly via
    `agent.team.value.label`."""

    LEADERSHIP = TeamMeta(
        id='leadership',
        label='Leadership',
        short_label='Leadership',
        description=(
            'They set direction, hold the line, and unblock you '
            'when something is stuck.'
        ),
        order=1,
    )

    PRODUCT_DESIGN = TeamMeta(
        id='product_design',
        label='Product & design',
        short_label='Product',
        description=(
            'They shape what gets built, who it is for, and how it '
            'should feel.'
        ),
        order=2,
    )

    ENGINEERING = TeamMeta(
        id='engineering',
        label='Engineering Core',
        short_label='Engineering',
        description=(
            'Web, services, data, infra: the people writing what '
            'runs in production.'
        ),
        order=3,
    )

    QUALITY = TeamMeta(
        id='quality',
        label='Quality & security',
        short_label='Quality',
        description=(
            'Tests, hardening, edge cases. They pressure-test the '
            'work before it ships.'
        ),
        order=4,
    )

    HIRING = TeamMeta(
        id='hiring',
        label='Hiring',
        short_label='Hiring',
        description=(
            'They work for a company hiring developers, never on a '
            'developer\'s project.'
        ),
        order=5,
    )

    @classmethod
    def by_id(cls, team_id: str) -> 'Team | None':
        for member in cls:
            if member.value.id == team_id:
                return member
        return None

    @classmethod
    def ordered(cls) -> list['Team']:
        """All teams in display order — useful for any surface that
        needs the full set, not just one agent's team."""
        return sorted(cls, key=lambda t: t.value.order)
