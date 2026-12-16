"""`SandboxCode` — the studio's files and Changes, from the ticket's sandbox while one is running."""

from __future__ import annotations

import logging
import uuid
from typing import TYPE_CHECKING, Any

from django.core.cache import cache
from django.utils import timezone

from apps.projects.services.codebase_file_service import CodebaseFileService, CodebaseReadError, DirEntry, DirListing, FileContent

from apps.sandboxes.models import Sandbox

if TYPE_CHECKING:
    from apps.projects.services.codebase_search import CodebaseSearch, SearchResults

__all__ = ['SandboxCode']

logger = logging.getLogger(__name__)

#: Long enough for a page opened between turns; the tree is read again after every turn anyway.
KEEP_SECONDS = 3_600
#: The largest file whose bytes are kept, as the explorer shows no bigger (images may be).
LARGEST = 1_000_000

KEPT, GONE, TOO_LARGE = 'kept', 'gone', 'too_large'


class SandboxCode:
    """GitHub has the work only once it is pushed, and each folder opened is a call against its limits. A running
    sandbox has all of it, so its tree is read on the worker in one exec, after each reply, a moment after the teammate
    edits, and when a page finds it old, and kept: the files and their sizes, the change since it left the default
    branch with what is not committed, and the bytes of each file that change touches. Every other file is as it is at
    that base, which the project's clone on this machine has, so nothing is asked of GitHub. With no sandbox running,
    or a clone that does not have the base yet, every answer here is None, and GitHub answers as before."""

    # ── read by the page ─────────────────────────────────────────────

    def entries(self, task: Any, parts: tuple[str, ...]) -> DirListing | None:
        """One folder of the sandbox's tree, or None to ask GitHub."""
        tree = self._tree(task)
        if tree is None:
            return None
        prefix = ''.join(f'{part}/' for part in parts)
        found: dict[str, DirEntry] = {}
        for path, size in tree['files']:
            if not path.startswith(prefix):
                continue
            name, nested, _ = path[len(prefix):].partition('/')
            found[name] = DirEntry(name=name, type='dir', size_bytes=0) if nested else DirEntry(name=name, type='file', size_bytes=size)
        if parts and not found:
            raise CodebaseReadError('not_found', 'There is nothing at that path.')
        return CodebaseFileService.listing('/'.join(parts), list(found.values()))

    def file(self, task: Any, parts: tuple[str, ...]) -> FileContent | None:
        """A file as the sandbox has it: one the change touches from what was kept, any other from the clone at the
        base. None to ask GitHub."""
        tree = self._tree(task)
        if tree is None:
            return None
        path = '/'.join(parts)
        kept = tree['local'].get(path)
        if kept == GONE:
            raise CodebaseReadError('not_found', 'There is nothing at that path.')
        if kept == TOO_LARGE:
            raise CodebaseReadError('too_large', 'This file is too big to show here. Open it on GitHub.')
        if kept == KEPT:
            data = cache.get(self._key(task.pk, 'file', tree['version'], path))
            return CodebaseFileService.content(path, data) if data is not None else None
        clone = self._clone(task, tree['base'])
        size = clone.size(tree['base'], path) if clone is not None else None
        if size is None:
            return None
        CodebaseFileService.require_shown_size(size, path)
        data = clone.blob(tree['base'], path)
        return CodebaseFileService.content(path, data) if data is not None else None

    def search(self, task: Any, query: str, *, match_case: bool, regex: bool) -> 'SearchResults | None':
        """The sandbox's code searched: the clone at the base, with each file the change touches as the sandbox has
        it. None to search as before."""
        tree = self._tree(task)
        clone = self._clone(task, tree['base']) if tree is not None else None
        if clone is None:
            return None
        files = {
            path: cache.get(self._key(task.pk, 'file', tree['version'], path)) if kept == KEPT else None
            for path, kept in tree['local'].items()
        }
        return clone.search_over(tree['base'], query, files, match_case=match_case, regex=regex)

    def changes(self, task: Any) -> list[dict] | None:
        """The sandbox's change since it left the default branch, uncommitted work included; None to ask GitHub."""
        tree = self._tree(task)
        return cache.get(self._key(task.pk, 'changes', tree['version'])) if tree is not None else None

    @staticmethod
    def _clone(task: Any, base: str) -> 'CodebaseSearch | None':
        """The project's clone on this machine, when it has the base; one fetched before the sandbox branched off
        does not."""
        from apps.projects.services.codebase_search import CodebaseSearch
        from apps.sprints.utils.subject_ids import project_of
        from services.developer import ProjectSandboxDev

        path = ProjectSandboxDev.checkout_for(project_of(task).pk)
        clone = CodebaseSearch(path) if (path / '.git').exists() else None
        return clone if clone is not None and clone.has_ref(base) else None

    def _tree(self, task: Any) -> dict | None:
        """The last tree read of the ticket's running sandbox, asking for another when it is old; None with no
        sandbox running or none read yet."""
        from apps.sandboxes.services.branch_sync import BranchSync
        from apps.sandboxes.services.machine_reads import MachineReads

        machine = BranchSync.machine(task)
        if machine is None:
            return None
        tree = cache.get(self._key(task.pk))
        fresh = tree if tree is not None and tree.get('sandbox_id') == str(machine.pk) else None
        MachineReads().ask(task, fresh['checked_at'] if fresh else None)
        return fresh

    # ── on the worker ────────────────────────────────────────────────

    def read(self, task: Any) -> None:
        """Read the running sandbox's tree, keep it, and tell the page. Never raises."""
        from apps.sandboxes.services.branch_sync import BranchSync
        from apps.sandboxes.services.sandbox_service import SandboxService

        machine = BranchSync.machine(task)
        if machine is None:
            return
        try:
            snapshot = SandboxService.attach(machine).tree_snapshot(largest=LARGEST)
        except Exception:
            logger.warning('sandbox: could not read the tree of %s', machine.pk, exc_info=True)
            return
        if snapshot is None:
            return
        self._keep(task, machine, snapshot)
        self._send(task)

    def saved(self, task: Any, box: Any, path: str, data: bytes) -> None:
        """After a person saved `path` into the running sandbox: that file alone brought up to date in what was kept,
        its bytes, its size and its change, rather than the whole tree read again for one file. A tree not kept for
        this sandbox is read whole. Never raises."""
        from services.developer.container.patch_files import PatchFiles

        from apps.sandboxes.services.branch_sync import BranchSync

        machine = BranchSync.machine(task)
        tree = cache.get(self._key(task.pk))
        if machine is None or tree is None or tree.get('sandbox_id') != str(machine.pk):
            self.read(task)
            return
        try:
            read = box.file_patch(tree['base'], path)
        except Exception:
            logger.warning('sandbox: could not read the change to %s in %s', path, machine.pk, exc_info=True)
            read = None
        if read is None:
            self.read(task)
            return
        blob_sha, patch = read
        version = tree['version']
        changes = cache.get(self._key(task.pk, 'changes', version)) or []
        change = PatchFiles.split(patch, {path: blob_sha})
        at = next((i for i, each in enumerate(changes) if each['path'] == path), None)
        if at is None:
            changes = [*changes, *change]
        else:
            changes = [*changes[:at], *change, *changes[at + 1:]]
        if change:
            cache.set(self._key(task.pk, 'file', version, path), data, KEEP_SECONDS)
            tree['local'][path] = KEPT
        else:
            tree['local'].pop(path, None)
        tree['files'] = [[each, len(data) if each == path else size] for each, size in tree['files']]
        cache.set(self._key(task.pk, 'changes', version), changes, KEEP_SECONDS)
        cache.set(self._key(task.pk), tree, KEEP_SECONDS)
        self._send(task)

    def _keep(self, task: Any, machine: Sandbox, snapshot: Any) -> None:
        """The changes and each file's bytes under this read's own version, then the tree that points at them, so a
        page never finds a tree whose files are not kept yet, nor mixes two reads. Older versions lapse."""
        version = uuid.uuid4().hex[:12]
        local = {}
        for path, data in snapshot.local.items():
            if path in snapshot.gone:
                local[path] = GONE
            elif data is None:
                local[path] = TOO_LARGE
            else:
                cache.set(self._key(task.pk, 'file', version, path), data, KEEP_SECONDS)
                local[path] = KEPT
        cache.set(self._key(task.pk, 'changes', version), snapshot.changes, KEEP_SECONDS)
        cache.set(self._key(task.pk), {
            'sandbox_id': str(machine.pk),
            'checked_at': timezone.now().isoformat(),
            'version': version,
            'base': snapshot.base,
            'files': snapshot.files,
            'local': local,
        }, KEEP_SECONDS)

    @staticmethod
    def _send(task: Any) -> None:
        from apps.realtime_v2 import RealtimeBus
        from apps.sprints.utils.subject_ids import live_of, project_of

        try:
            RealtimeBus.task_live.publish(project_of(task).pk, 'machine_code', **live_of(task))
        except Exception:
            logger.warning('sandbox: could not say the tree of task %s was read', task.pk, exc_info=True)

    @staticmethod
    def _key(task_id: Any, *rest: str) -> str:
        return ':'.join(('sandbox:code', str(task_id), *rest))
