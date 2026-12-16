"""`ProjectMap` — the repository's layout, for the top of every run's prompt."""
from __future__ import annotations

import logging
import subprocess
from collections import defaultdict
from pathlib import Path, PurePosixPath

__all__ = ['ProjectMap']

logger = logging.getLogger(__name__)

#: How deep the layout goes before a folder's own folders are only named.
DEPTH = 3
#: A map longer than this stops being read and starts being skimmed.
MAX_LINES = 60
#: Folders named on one line, before "and N more".
MAX_NAMED = 30
#: Past this many subfolders, a folder names them on one line rather than
#: giving each its own.
MAX_LISTED = 12

HEADER = """
## The project's layout

The repository's folders, from its default branch, with how many files \
each holds. Start from here rather than listing directories:
"""


class ProjectMap:
    """Read from the default branch, not the working tree: the same text on
    every run of a project until that branch moves, so it is read from the
    prompt cache rather than paid for again."""

    def __init__(self, tree: Path) -> None:
        self._tree = tree

    def section(self) -> str:
        """The map as a prompt section, or '' when git cannot list the files."""
        paths = self._files()
        return f'{HEADER}\n{self.render(paths)}\n' if paths else ''

    @classmethod
    def render(cls, paths: list[str]) -> str:
        counts: dict[PurePosixPath, int] = defaultdict(int)
        children: dict[PurePosixPath, set[str]] = defaultdict(set)
        top_files: list[str] = []
        for path in paths:
            parts = PurePosixPath(path).parts
            if len(parts) == 1:
                top_files.append(path)
                continue
            for depth in range(1, len(parts)):
                folder = PurePosixPath(*parts[:depth])
                counts[folder] += 1
                if depth > 1:
                    children[PurePosixPath(*parts[:depth - 1])].add(parts[depth - 1])
        lines: list[str] = []
        cls._walk(PurePosixPath(), counts, children, lines, depth=1)
        if top_files:
            lines.append('Files at the root: ' + ', '.join(sorted(top_files)[:MAX_NAMED * 2]))
        if len(lines) > MAX_LINES:
            lines = lines[:MAX_LINES] + [f'… and {len(lines) - MAX_LINES} more lines of layout']
        return '\n'.join(lines)

    @classmethod
    def _walk(cls, parent, counts, children, lines, *, depth: int) -> None:
        here = sorted(folder for folder in counts if folder.parent == parent and len(folder.parts) == depth)
        for folder in here:
            indent = '  ' * (depth - 1)
            below = sorted(children.get(folder, ()))
            if depth == 1 and folder.name.startswith('.'):
                # Tooling, not the project's code: one line is enough.
                lines.append(f'{indent}{folder.name}/ ({counts[folder]})')
                continue
            if below and (depth == DEPTH or len(below) > MAX_LISTED):
                named = ', '.join(f'{name}/' for name in below[:MAX_NAMED])
                more = f', and {len(below) - MAX_NAMED} more' if len(below) > MAX_NAMED else ''
                lines.append(f'{indent}{folder.name}/ ({counts[folder]}): {named}{more}')
                continue
            lines.append(f'{indent}{folder.name}/ ({counts[folder]})')
            if depth < DEPTH:
                cls._walk(folder, counts, children, lines, depth=depth + 1)

    def _files(self) -> list[str]:
        """Every file the default branch holds, or the working tree's HEAD
        when the default branch cannot be found."""
        for ref in ('origin/HEAD', 'HEAD'):
            try:
                listed = subprocess.run(
                    ['git', '-C', str(self._tree), 'ls-tree', '-r', '--name-only', ref],
                    capture_output=True, text=True, timeout=30,
                )
            except (OSError, subprocess.TimeoutExpired):
                logger.warning('map: could not list %s', self._tree, exc_info=True)
                return []
            if listed.returncode == 0:
                return [line for line in listed.stdout.splitlines() if line]
        return []
