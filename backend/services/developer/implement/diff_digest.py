"""`DiffDigest` — a branch's diff, cut to what a prompt can carry."""

from __future__ import annotations

import re
from dataclasses import dataclass, field

__all__ = ['DiffDigest']

#: The whole diff a prompt carries, in lines.
MAX_LINES = 1500
#: One file's share: past this it is a lockfile, a migration or generated
#: code more often than a change worth reading line by line.
MAX_FILE_LINES = 400

_FILE = re.compile(r'(?m)^(?=diff --git )')
_PATH = re.compile(r'^diff --git a/.+? b/(.+)$', re.MULTILINE)


@dataclass(frozen=True)
class DiffDigest:
    #: The part of the diff shown, file by file, whole.
    shown: str = ''
    #: Each file left out, with how many lines of diff it had.
    left_out: tuple[tuple[str, int], ...] = field(default_factory=tuple)

    @classmethod
    def of(cls, patch: str) -> 'DiffDigest':
        """Files in the diff's own order, each whole or not at all, until the
        budget is spent. A file too large for its share is left out even when
        the budget has room, so one generated file cannot crowd out the rest."""
        shown: list[str] = []
        left_out: list[tuple[str, int]] = []
        spent = 0
        for part in (piece for piece in _FILE.split(patch) if piece.strip()):
            lines = part.count('\n') + (0 if part.endswith('\n') else 1)
            if lines > MAX_FILE_LINES or spent + lines > MAX_LINES:
                left_out.append((cls._path(part), lines))
                continue
            shown.append(part if part.endswith('\n') else part + '\n')
            spent += lines
        return cls(shown=''.join(shown), left_out=tuple(left_out))

    @staticmethod
    def _path(part: str) -> str:
        found = _PATH.search(part)
        return found.group(1) if found else part.split('\n', 1)[0]
