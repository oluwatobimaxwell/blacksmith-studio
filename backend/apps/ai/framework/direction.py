"""Whether the person in a conversation may direct the agents.

On a professional project the person is a colleague: they ask, and the
agents do it. Someone on a training ground, or a candidate on a work
trial, cannot: there the agents decide what goes on the board."""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.organizations.services.workspace_standing.workspace_standing import WorkspaceStanding

__all__ = ['DIRECTED', 'can_direct']

#: The key a tool lists in `project_modes` to be offered to people who
#: can direct the agents, whatever the project's own mode is called.
DIRECTED = 'directed'


def can_direct(mode: str, standing: 'WorkspaceStanding | None') -> bool:
    return mode == 'professional' and not (standing is not None and standing.is_candidate)
