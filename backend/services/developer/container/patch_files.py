"""`PatchFiles` — one `git diff`, cut into its files, in the shape GitHub gives a pull request's files."""

from __future__ import annotations

import re

__all__ = ['PatchFiles']

#: Past this a file's patch is not inlined, as GitHub does not inline one past its own limit.
MAX_PATCH_CHARS = 200_000

FILE_START = re.compile(r'(?m)^(?=diff --git )')


class PatchFiles:
    @classmethod
    def split(cls, patch: str, shas: dict[str, str] | None = None) -> list[dict]:
        """Each file's change: `path`, `status` (added, removed, renamed, modified), the lines added and deleted, the
        hunks from the first `@@` (None for a binary file or one past `MAX_PATCH_CHARS`), and its blob sha from
        `shas`, empty for a removed file."""
        files = [cls._file(block, shas or {}) for block in FILE_START.split(patch) if block.startswith('diff --git ')]
        return [one for one in files if one is not None]

    @staticmethod
    def _file(block: str, shas: dict[str, str]) -> dict | None:
        lines = block.splitlines()
        first = next((i for i, line in enumerate(lines) if line.startswith('@@')), len(lines))
        header, hunks = lines[:first], lines[first:]
        path = PatchFiles._path(header)
        if not path:
            return None
        status = 'modified'
        if any(line.startswith('new file mode') for line in header) or '--- /dev/null' in header:
            status = 'added'
        elif any(line.startswith('deleted file mode') for line in header) or '+++ /dev/null' in header:
            status = 'removed'
        elif any(line.startswith('rename from ') for line in header):
            status = 'renamed'
        binary = any(line.startswith('Binary files ') for line in header)
        text = '\n'.join(hunks)
        return {
            'path': path,
            'status': status,
            'additions': sum(1 for line in hunks if line.startswith('+')),
            'deletions': sum(1 for line in hunks if line.startswith('-')),
            'patch': None if binary or len(text) > MAX_PATCH_CHARS else text,
            'sha': '' if status == 'removed' else shas.get(path, ''),
        }

    @staticmethod
    def _path(header: list[str]) -> str:
        """The file's path after the change: where it went for a rename, where it was for a removal."""
        for line in header:
            if line.startswith('rename to '):
                return line[len('rename to '):]
        for line in header:
            if line.startswith('+++ b/'):
                return line[len('+++ b/'):]
        for line in header:
            if line.startswith('--- a/'):
                return line[len('--- a/'):]
        start = header[0][len('diff --git '):] if header else ''
        return start.rpartition(' b/')[2]
