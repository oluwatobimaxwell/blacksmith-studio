"""`TreePath` — a path a scanner reported in the sandbox, as a path in the repository."""

from __future__ import annotations

import posixpath

__all__ = ['TreePath']


class TreePath:
    """Every report names files where the repository was cloned; a finding keeps them as the repository names them.
    A tool that reports paths relative to its own working folder gives that folder too."""

    def __init__(self, tree: str, workdir: str = '') -> None:
        self._tree = tree.rstrip('/') + '/'
        self._workdir = workdir

    def relative(self, path: str) -> str:
        if self._workdir:
            path = posixpath.normpath(posixpath.join(self._workdir, path))
        return path[len(self._tree):] if path.startswith(self._tree) else path.lstrip('/')
