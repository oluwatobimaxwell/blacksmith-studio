"""`FileEdits` — each file an agent edits, read back from its sandbox as the edit lands."""

from __future__ import annotations

import logging
from dataclasses import asdict, replace
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from services.developer.container import AgentSandbox

__all__ = ['FILE_CHANGE', 'FileEdits']

logger = logging.getLogger(__name__)

#: The event this adds to a run's stream: one edit's file, as the edit left it.
FILE_CHANGE = 'file_change'

#: The tools that change a file they name.
EDIT_TOOLS = frozenset({'Write', 'Edit', 'MultiEdit', 'NotebookEdit'})

#: Past this a patch is not inlined, as GitHub does not inline one past its
#: own limit: the step says it cannot show the change rather than send it.
MAX_PATCH_CHARS = 200_000


class FileEdits:
    """GitHub has a file's change only once the work is pushed. A sandbox has
    it the moment an edit lands, so each edit is read back there and handed
    on as a `file_change` event keyed by its tool call, the way a command's
    output is: the step opens to what that edit did, while the agent is
    still working.

    Measured from `base`, where the sandbox's tree started, so a step shows
    the file's whole change on the branch, as a pull request would."""

    def __init__(self, box: 'AgentSandbox', base: str) -> None:
        self._box = box
        self._base = base
        self._paths: dict[str, str] = {}

    def after(self, event: dict[str, Any]) -> dict[str, Any] | None:
        """The `file_change` an event completes, or None."""
        kind = event.get('kind')
        if kind == 'tool' and event.get('name') in EDIT_TOOLS:
            from services.developer.container import AgentSandbox

            path = AgentSandbox.tree_path(str(event.get('path') or ''))
            if path and event.get('id'):
                self._paths[event['id']] = path
            return None
        if kind != 'tool_result':
            return None
        path = self._paths.pop(str(event.get('id') or ''), '')
        if not path or event.get('failed') or not self._base:
            return None
        return self._read(str(event['id']), path)

    def _read(self, ref: str, path: str) -> dict[str, Any] | None:
        """Never raises: a file that cannot be read back leaves its step with
        what it had before, and the run goes on."""
        try:
            change = self._box.change_since(self._base, path)
        except Exception:
            logger.warning('file edits: could not read %s back from the sandbox', path, exc_info=True)
            return None
        if change is None:
            return None
        if len(change.patch) > MAX_PATCH_CHARS:
            change = replace(change, patch=None)
        return {'kind': FILE_CHANGE, 'id': ref, 'change': asdict(change)}
