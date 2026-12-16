"""`TreeSnapshot` — a sandbox's tree as the studio shows it: its files, what it changed, and the files GitHub lacks."""

from __future__ import annotations

import base64
from dataclasses import dataclass, field

from services.developer.container.patch_files import PatchFiles

__all__ = ['TREE_SNAPSHOT', 'TreeSnapshot']

#: Section markers, on lines of their own. Not `@@`, which starts every hunk.
MARK = '::bsx:'

#: Called as `sh -c TREE_SNAPSHOT <tree> <graph dir> <largest file kept>`. Prints, in sections: HEAD; the base, where
#: HEAD left the default branch; every file shown with its size; each changed file's blob sha; each file changed since
#: the base with its bytes in base64, `-` for one deleted and `+` for one too big to keep; then that change as one
#: patch. Uncommitted work and new files count as changed. Every other file is as it is at the base. Optional locks
#: off, so nothing here holds the index while the agent is using it.
TREE_SNAPSHOT = (
    'cd "$0" || exit 2; g=$1; m=$2; export GIT_OPTIONAL_LOCKS=0; x=":(exclude)$g"; '
    'b=$(git merge-base HEAD refs/remotes/origin/HEAD 2>/dev/null || git rev-parse HEAD); '
    f'echo "{MARK}head $(git rev-parse HEAD)"; echo "{MARK}base $b"; '
    f'echo "{MARK}files"; '
    'git ls-files -co --exclude-standard -z -- . "$x" | xargs -0 -r stat -c "%s\t%n" 2>/dev/null; '
    'changed() { { git diff --name-only "$1" -- . "$x"; git ls-files -o --exclude-standard -- . "$x"; } | sort -u; }; '
    f'echo "{MARK}shas"; '
    'changed "$b" | while IFS= read -r p; do [ -f "$p" ] && printf "%s\t%s\n" "$(git hash-object -- "$p")" "$p"; done; '
    f'echo "{MARK}local"; '
    'changed "$b" | while IFS= read -r p; do '
    'if [ ! -e "$p" ]; then printf "%s\t-\n" "$p"; '
    'elif [ -f "$p" ] && [ "$(stat -c %s "$p")" -le "$m" ]; then printf "%s\t%s\n" "$p" "$(base64 -w0 "$p")"; '
    'else printf "%s\t+\n" "$p"; fi; done; '
    f'echo "{MARK}patch"; '
    'git diff --no-color -M "$b" -- . "$x"; '
    'git ls-files -o --exclude-standard -z -- . "$x" | xargs -0 -r -n1 git diff --no-color --no-index -- /dev/null; '
    'exit 0'
)

#: How a file that differs from GitHub is kept: its bytes, or why not.
GONE = '-'
TOO_LARGE = '+'


@dataclass(frozen=True)
class TreeSnapshot:
    head: str
    #: Where HEAD left the default branch: every file not in `local` is as it is here.
    base: str
    #: Every file in the tree, with its size, as `[path, size]`.
    files: list[list] = field(default_factory=list)
    #: What the tree changed since `base`, in the shape GitHub gives a pull request's files.
    changes: list[dict] = field(default_factory=list)
    #: The files changed since `base`: their bytes, or None when deleted or too big to keep.
    local: dict[str, bytes | None] = field(default_factory=dict)
    #: Of `local`, the ones deleted here.
    gone: frozenset[str] = frozenset()

    @classmethod
    def from_output(cls, output: str) -> 'TreeSnapshot | None':
        """The snapshot, or None for output that is not what `TREE_SNAPSHOT` prints."""
        head_part, sep, patch = output.partition(f'\n{MARK}patch\n')
        if not sep:
            return None
        sections: dict[str, list[str]] = {}
        values: dict[str, str] = {}
        current = ''
        for line in head_part.splitlines():
            if line.startswith(MARK):
                name, _, value = line[len(MARK):].partition(' ')
                current, values[name] = name, value
                sections[name] = []
            elif current:
                sections[current].append(line)
        if not values.get('head'):
            return None
        shas = dict(reversed(row.split('\t', 1)) for row in sections.get('shas', []) if '\t' in row)
        local: dict[str, bytes | None] = {}
        for row in sections.get('local', []):
            path, _, kept = row.partition('\t')
            local[path] = None if kept in (GONE, TOO_LARGE) else base64.b64decode(kept)
        return cls(
            head=values['head'],
            base=values.get('base', ''),
            files=[[path, int(size)] for size, _, path in (row.partition('\t') for row in sections.get('files', [])) if size.isdigit()],
            changes=PatchFiles.split(patch, shas),
            local=local,
            gone=frozenset(row.partition('\t')[0] for row in sections.get('local', []) if row.endswith(f'\t{GONE}')),
        )
