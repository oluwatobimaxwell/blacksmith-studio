"""`FileSave` — one file written into a sandbox's tree by a person, unless the tree moved on since they opened it."""

from __future__ import annotations

import base64
from dataclasses import dataclass

from services.developer.container.tree_snapshot import MARK

__all__ = ['CHANGED', 'FAILED', 'GONE', 'NEW', 'REFUSED', 'SAVE_FILE', 'SAVED', 'FileSave']

#: Called as `sh -c SAVE_FILE <tree> <path> <sha256 opened at> <base64 chunk>...`. Writes the chunks' bytes over the
#: file in place, keeping its mode, only while the file is still the one opened. Otherwise prints what it is now, for
#: the person to choose between. A link or a path out of the tree is refused. Always exits 0 once it got that far, so
#: the outcome is read from the output and never from stderr. A file that moved on is named by its sha256 alone: the
#: person sees its contents once the tree is read again, as every other read of it does. Opened at no sha256 (`NEW`), the
#: file is one the person adds: written, its folders made, only while there is none, else named as one that moved on.
SAVE_FILE = (
    'cd "$0" || exit 2; p=$1; want=$2; shift 2; '
    'r=$(realpath -m -- "$p"); '
    f'case "$r" in "$PWD"/*) ;; *) echo "{MARK}refused"; exit 0;; esac; '
    f'if [ -L "$p" ] || [ -d "$p" ]; then echo "{MARK}refused"; exit 0; fi; '
    'if [ -f "$p" ]; then have=$(sha256sum -- "$p" | cut -d" " -f1); '
    f'if [ "$have" != "$want" ]; then echo "{MARK}changed $have"; exit 0; fi; '
    f'elif [ -n "$want" ]; then echo "{MARK}gone"; exit 0; '
    f'else mkdir -p -- "$(dirname -- "$p")" || {{ echo "{MARK}failed"; exit 0; }}; fi; '
    't=$(mktemp) || exit 2; printf "%s" "$@" | base64 -d > "$t" && cat -- "$t" > "$p"; s=$?; rm -f -- "$t"; '
    f'[ $s -eq 0 ] && echo "{MARK}saved" || echo "{MARK}failed"; exit 0'
)

#: Below Linux's limit on one argument (128 KiB), so a file of up to a megabyte goes over in one exec.
CHUNK_CHARS = 120_000

SAVED, CHANGED, GONE, REFUSED, FAILED = 'saved', 'changed', 'gone', 'refused', 'failed'
#: The sha256 a file the person adds is opened at: none, as it has no copy yet.
NEW = ''


@dataclass(frozen=True)
class FileSave:
    outcome: str
    #: For `changed`: the sha256 of the file as the sandbox has it now.
    theirs_sha: str = ''

    @staticmethod
    def argv(work_tree: str, path: str, data: bytes, opened_sha: str) -> list[str]:
        encoded = base64.b64encode(data).decode('ascii')
        chunks = [encoded[i:i + CHUNK_CHARS] for i in range(0, len(encoded), CHUNK_CHARS)] or ['']
        return ['sh', '-c', SAVE_FILE, work_tree, path, opened_sha, *chunks]

    @classmethod
    def from_output(cls, output: str) -> 'FileSave':
        line = next((line for line in output.splitlines() if line.startswith(MARK)), None)
        if line is None:
            return cls(FAILED)
        word, _, sha = line[len(MARK):].partition(' ')
        if word == CHANGED:
            return cls(CHANGED, theirs_sha=sha.strip())
        return cls(word if word in (SAVED, GONE, REFUSED) else FAILED)
