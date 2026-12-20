"""`RepoFileTarget` — a file a person saved into the repository's tree in a ticket's or a chat's sandbox."""

from __future__ import annotations

from typing import Any

from apps.sandboxes.services.file_saves import NO_MACHINE
from services.developer.container.file_save import CHANGED, GONE, SAVED
from services.developer.container.spec import WORK_TREE

__all__ = ['RepoFileTarget']


class RepoFileTarget:
    def __init__(self, task: Any) -> None:
        self._task = task

    def hold(self, save_id: str) -> tuple[Any, Any] | str:
        """The ticket's or the chat's running sandbox and a client for it; NO_MACHINE when none runs."""
        from apps.sandboxes.services.branch_sync import BranchSync
        from apps.sandboxes.services.sandbox_service import SandboxService

        machine = BranchSync.machine(self._task)
        if machine is None:
            return NO_MACHINE
        return machine, SandboxService.attach(machine)

    def let_go(self) -> None:
        pass

    def root(self, box: Any) -> str:
        return WORK_TREE

    def after(self, machine: Any, box: Any, path: str, data: bytes, outcome: str) -> str:
        """The tree kept for the page brought up to date: the one file saved, or the whole tree read again when the
        machine's copy had moved on, which is not this save's to know."""
        from apps.sandboxes.services.sandbox_code import SandboxCode

        if outcome == SAVED:
            SandboxCode().saved(self._task, box, path, data)
        elif outcome in (CHANGED, GONE):
            SandboxCode().read(self._task)
        return outcome
