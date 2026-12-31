"""`FileSaves` — a file a person edited in the studio, written into the ticket's or the chat's running sandbox."""

from __future__ import annotations

import logging
from typing import Any

from apps.projects.models.enums.file_encoding import FileEncoding
from apps.projects.services.codebase_file_service import CodebaseFileService, CodebaseReadError
from services.developer.container.file_save import FAILED, REFUSED, SAVED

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
    def refusal(
        task: Any, path: str, content: str, *, user: Any = None, app_id: Any = None, encoding: str = FileEncoding.UTF8
    ) -> str:
        """Why the save cannot be queued, or ''. Paths go by the rule every read of the branch goes by; a file of a
        Studio app, `app_id`, by who may change the app too. `content` is the file as `encoding` holds it."""
        if app_id is not None:
            from apps.studio_apps.builds.app_file_target import AppFileTarget

            refusal = AppFileTarget.refusal(task, app_id, user)
            if refusal:
                return refusal
        from apps.github.services.project_branch_files import ProjectBranchFiles

        from apps.sandboxes.services.branch_sync import BranchSync

        try:
            parts = ProjectBranchFiles.parts(path)
        except CodebaseReadError:
            parts = ()
        if not parts or CodebaseFileService.hides(parts, is_dir=False):
            return 'This file cannot be edited here.'
        try:
            data = FileEncoding(encoding).bytes_of(content)
        except ValueError as error:
            return str(error)
        if len(data) > LARGEST:
            return 'This file is too big to save here.'
        if BranchSync.machine(task) is None:
            return 'Start the machine to edit files.'
        return ''

    # ── on the worker ────────────────────────────────────────────────

    def save(
        self,
        task: Any,
        *,
        save_id: str,
        path: str,
        content: str,
        opened_sha: str,
        requester: Any,
        app: Any = None,
        encoding: str = FileEncoding.UTF8,
    ) -> str:
        """Write the file into the repository's tree, or into the folder of the Studio app `app`, or find why not,
        and send the outcome, with the sandbox held until it is sent. REFUSED once `requester`, who asked for it, may
        no longer decide on the ticket or the chat. Never raises."""
        from apps.sandboxes.services.repo_file_target import RepoFileTarget
        from apps.sprints.services.tasks.task_ownership import TaskOwnership

        if app is not None:
            from apps.studio_apps.builds.app_file_target import AppFileTarget

            target = AppFileTarget(task, app, requester)
        else:
            target = RepoFileTarget(task)
        try:
            held = target.hold(save_id) if requester and TaskOwnership.may_decide(requester, task) else REFUSED
        except Exception:
            logger.warning('file saves: could not hold a sandbox to write %s', path, exc_info=True)
            held = FAILED
        if isinstance(held, str):
            target.let_go()
            self._send(task, save_id, path, held)
            return held
        try:
            return self._write(
                task,
                target,
                held,
                save_id=save_id,
                path=path,
                data=FileEncoding(encoding).bytes_of(content),
                opened_sha=opened_sha,
            )
        finally:
            target.let_go()

    def _write(
        self, task: Any, target: Any, held: tuple[Any, Any], *, save_id: str, path: str, data: bytes, opened_sha: str
    ) -> str:
        machine, box = held
        try:
            root = target.root(box)
            result = box.save_file(path, data, opened_sha=opened_sha, root=root) if root else None
            outcome = target.after(machine, box, path, data, result.outcome) if result else FAILED
        except Exception:
            logger.warning('file saves: could not write %s into sandbox %s', path, machine.pk, exc_info=True)
            result, outcome = None, FAILED
        sha = CodebaseFileService.sha(data) if outcome == SAVED else ''
        self._send(task, save_id, path, outcome, sha=sha, theirs_sha=result.theirs_sha if result else '')
        return outcome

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
