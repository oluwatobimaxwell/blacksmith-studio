"""`FileSaves` — a file a person edited in the studio, written into the ticket's or the chat's running sandbox."""

from __future__ import annotations

import logging
from typing import Any

from apps.projects.services.codebase_file_service import CodebaseFileService, CodebaseReadError
from services.developer.container.file_save import CHANGED, FAILED, GONE, SAVED

from apps.sandboxes.services.sandbox_code import LARGEST

__all__ = ['FileSaves']

logger = logging.getLogger(__name__)

#: The event a save's outcome is sent as, on the project's channel.
FILE_SAVED = 'file_saved'
#: No machine was running by the time the worker came to write.
NO_MACHINE = 'no_machine'


class FileSaves:
    """Only the worker reaches a sandbox, so the endpoint queues a save and its outcome comes on the project's channel,
    matched by `save_id`. A save names the file's sha256 as it was opened. When the sandbox's copy has moved on since,
    the teammate's edit, say, nothing is written and the outcome names the copy it has now by its sha256, read again
    with the tree, for the person to keep theirs over it or take it instead. Sent on the project's channel, so it
    carries no file's contents. A save that wrote carries the file's new sha256, for the next save from the same
    editor to name. Nothing is committed: the edit goes out with the next push, as the agent's do."""

    # ── asked by the endpoint ────────────────────────────────────────

    @staticmethod
    def refusal(task: Any, path: str, content: str) -> str:
        """Why the save cannot be queued, or ''. Paths go by the rule every read of the branch goes by."""
        from apps.github.services.project_branch_files import ProjectBranchFiles

        from apps.sandboxes.services.branch_sync import BranchSync

        try:
            parts = ProjectBranchFiles.parts(path)
        except CodebaseReadError:
            parts = ()
        if not parts or CodebaseFileService.hides(parts, is_dir=False):
            return 'This file cannot be edited here.'
        if len(content.encode('utf-8')) > LARGEST:
            return 'This file is too big to save here.'
        if BranchSync.machine(task) is None:
            return 'Start the machine to edit files.'
        return ''

    # ── on the worker ────────────────────────────────────────────────

    def save(self, task: Any, *, save_id: str, path: str, content: str, opened_sha: str) -> str:
        """Write the file, or find why not, and send the outcome. Never raises."""
        from apps.sandboxes.services.branch_sync import BranchSync
        from apps.sandboxes.services.sandbox_code import SandboxCode
        from apps.sandboxes.services.sandbox_service import SandboxService

        machine = BranchSync.machine(task)
        if machine is None:
            self._send(task, save_id, path, NO_MACHINE)
            return NO_MACHINE
        data = content.encode('utf-8')
        try:
            box = SandboxService.attach(machine)
            result = box.save_file(path, data, opened_sha=opened_sha)
        except Exception:
            logger.warning('file saves: could not write %s into sandbox %s', path, machine.pk, exc_info=True)
            self._send(task, save_id, path, FAILED)
            return FAILED
        sha = CodebaseFileService.sha(data) if result.outcome == SAVED else ''
        self._send(task, save_id, path, result.outcome, sha=sha, theirs_sha=result.theirs_sha)
        if result.outcome == SAVED:
            SandboxCode().saved(task, box, path, data)
        elif result.outcome in (CHANGED, GONE):
            # What the machine has now is not this save's to know: read it as any change is read.
            SandboxCode().read(task)
        return result.outcome

    @staticmethod
    def _send(task: Any, save_id: str, path: str, outcome: str, *, sha: str = '', theirs_sha: str = '') -> None:
        from apps.realtime_v2 import RealtimeBus
        from apps.sprints.utils.subject_ids import live_of, project_of

        try:
            RealtimeBus.task_live.publish(
                project_of(task).pk, FILE_SAVED,
                save_id=save_id, path=path, outcome=outcome, sha=sha, theirs_sha=theirs_sha, **live_of(task),
            )
        except Exception:
            logger.warning('file saves: could not send the outcome of saving %s', path, exc_info=True)
