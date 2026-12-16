from __future__ import annotations

from dataclasses import dataclass

from apps.organizations.enums import WorkspaceRole

__all__ = ['WorkspaceStanding']


@dataclass(frozen=True)
class WorkspaceStanding:
    """A person's place in one workspace: what the workspace is, and who
    they are in it. `manager_role` is set only for a manager."""

    workspace_name: str
    kind: str
    role: WorkspaceRole
    manager_role: str = ''

    @property
    def is_candidate(self) -> bool:
        return self.role == WorkspaceRole.CANDIDATE
