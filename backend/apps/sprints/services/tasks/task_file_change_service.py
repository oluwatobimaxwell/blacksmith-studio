"""`TaskFileChangeService` — a file the agent of a ticket or a project session changed, read from its sandbox or this machine.

The pull request is GitHub's account of the change, and there is none
until the work is pushed and opened. The project's checkout has it all
along: in the agent's tree while it writes, on the ticket's branch once
it has pushed.
"""

from __future__ import annotations

from dataclasses import asdict
from typing import TYPE_CHECKING

from apps.sprints.models import ProjectSession, Task
from apps.sprints.utils.subject_ids import branch_of, project_of

if TYPE_CHECKING:
    from services.developer.github.file_change import FileChange

__all__ = ['TaskFileChangeService']


class TaskFileChangeService:
    @staticmethod
    def change(task: 'Task | ProjectSession', path: str) -> dict | None:
        """The ticket's change to `path`, in the shape GitHub gives a pull request's file: from its sandbox while one
        is running, uncommitted work included, else from the project's checkout."""
        from apps.sandboxes.services import SandboxCode

        changes = SandboxCode().changes(task)
        if changes is not None:
            return next((change for change in changes if change['path'] == path.strip()), None)
        local = TaskFileChangeService._on_disk(task, path)
        return asdict(local) if local is not None else None

    @staticmethod
    def _on_disk(task: 'Task | ProjectSession', path: str) -> 'FileChange | None':
        # Here rather than at the top: `services.developer` imports back into this app.
        from services.developer import ProjectSandboxDev
        from services.developer.github.file_change import LocalFileChanges

        checkout = ProjectSandboxDev.checkout_for(project_of(task).pk)
        return LocalFileChanges(checkout).change(branch=branch_of(task), path=path.strip())
