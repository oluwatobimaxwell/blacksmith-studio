"""`RunPatch` — what a teammate wrote, as a diff.

The unit of work that crosses from the agent's tree to the trusted
one. A patch rather than a pushed branch because of where each half
runs: the agent's tree is disposable and will one day be a container
with no credential in it, and the only thing that has to come back
from there is what changed.

Inert on purpose. It carries text and can describe itself; applying it
is `Repository.apply_patch`, and deciding whether to is the caller's.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

__all__ = ['RunPatch']

#: `diff --git a/x b/x` opens every file in a patch, including the
#: binary ones, which is why this counts headers rather than `+++`
#: lines.
_FILE_HEADER = re.compile(r'^diff --git ', re.MULTILINE)


@dataclass(frozen=True)
class RunPatch:
    diff: str = ''

    @property
    def is_empty(self) -> bool:
        """Nothing was written, or nothing git would keep.

        A run that reads the code and finds the ticket already
        satisfied lands here, and it is an honest ending rather than a
        failure.
        """
        return not self.diff.strip()

    @property
    def files(self) -> int:
        return len(_FILE_HEADER.findall(self.diff))

    @property
    def size(self) -> int:
        """Bytes on the wire, which is the number a ceiling is set
        in — not characters, which is the number Python would give."""
        return len(self.diff.encode('utf-8'))

    def __str__(self) -> str:
        if self.is_empty:
            return 'no change'
        return f'{self.files} file(s), {self.size} bytes'
