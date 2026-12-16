"""Which commit a checkout is sitting on.

Read off the files rather than by running `git`. Two reasons, and the
second is the one that decided it: a subprocess per request is a cost
the read path should not carry, and the web container mounts the
workspace read-only, where some git operations want to write a lock
even to answer a question.

So this reads `.git` directly. `HEAD` is either a raw sha, when the
checkout is detached, or `ref: refs/heads/<branch>`, in which case the
sha is in the file that names or, for a repository that has been
packed, in `packed-refs`. Those three cases are all of them for a
clone we made ourselves.

An unreadable checkout answers with an empty string, which the caller
reads as "cannot tell" and treats as not stale. Rebuilding the graph
on every request because we could not find a sha would be a worse
failure than showing one that is slightly behind.
"""

from __future__ import annotations

import logging
from pathlib import Path

logger = logging.getLogger(__name__)


class CheckoutRevision:
    @classmethod
    def read(cls, root: Path) -> str:
        head = root / '.git' / 'HEAD'
        try:
            raw = head.read_text(encoding='utf-8').strip()
        except (OSError, ValueError):
            return ''

        if not raw.startswith('ref:'):
            # Detached: HEAD holds the sha itself.
            return raw if cls._looks_like_sha(raw) else ''

        ref = raw.split(' ', 1)[-1].strip()
        return cls._loose(root, ref) or cls._packed(root, ref)

    @staticmethod
    def _looks_like_sha(value: str) -> bool:
        return len(value) >= 7 and all(
            char in '0123456789abcdef' for char in value.lower()
        )

    @classmethod
    def _loose(cls, root: Path, ref: str) -> str:
        try:
            value = (root / '.git' / ref).read_text(encoding='utf-8').strip()
        except (OSError, ValueError):
            return ''
        return value if cls._looks_like_sha(value) else ''

    @classmethod
    def _packed(cls, root: Path, ref: str) -> str:
        """`git gc` moves refs into one file and deletes the loose ones,
        so a checkout that has been packed has no `refs/heads/main` to
        read."""
        try:
            lines = (
                (root / '.git' / 'packed-refs')
                .read_text(encoding='utf-8')
                .splitlines()
            )
        except (OSError, ValueError):
            return ''

        for line in lines:
            if line.startswith('#') or line.startswith('^'):
                continue
            parts = line.split(' ', 1)
            if len(parts) == 2 and parts[1].strip() == ref:
                return parts[0].strip()
        return ''
