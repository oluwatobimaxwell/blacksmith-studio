"""`ReadOnlyCommand` — whether a shell command only reads, so it may run while the agent is planning.

Every part of the command, between `;`, `&&`, `||`, `|` and new lines, must start with a reading command, and none
may write to a file or run another command inside it. A narrow list on purpose: what is not on it waits for the plan
to be approved.
"""
from __future__ import annotations

import re
import shlex

__all__ = ['ReadOnlyCommand']

_PARTS = re.compile(r'\|\||&&|[;|\n]')
#: A write to a file (`>`, `>>`, `tee`), or a command run inside this one.
_WRITES = re.compile(r'(?<![0-9&])>(?!&)|>>|\$\(|`|<\(')
_REDIRECTS_OUT = re.compile(r'\d?>\s*/dev/null|2>&1')


class ReadOnlyCommand:
    READERS = frozenset({
        'ls', 'cat', 'head', 'tail', 'wc', 'grep', 'rg', 'find', 'tree', 'pwd', 'echo', 'file', 'stat', 'du', 'which',
        'diff', 'sort', 'uniq', 'cut', 'jq',
    })
    GIT_READERS = frozenset({'status', 'log', 'diff', 'show', 'branch', 'blame', 'ls-files', 'ls-tree', 'grep', 'rev-parse'})
    #: Options that make a reader change something.
    CHANGING = frozenset({'-delete', '-exec', '-execdir', '-ok', '-fprint', '-D', '-d', '-m', '-M', '--delete'})

    @classmethod
    def allows(cls, command: str) -> bool:
        if _WRITES.search(_REDIRECTS_OUT.sub('', command)):
            return False
        parts = [part.strip() for part in _PARTS.split(command) if part.strip()]
        return bool(parts) and all(cls._reads(part) for part in parts)

    @classmethod
    def _reads(cls, part: str) -> bool:
        try:
            words = shlex.split(_REDIRECTS_OUT.sub('', part))
        except ValueError:
            return False
        if not words or cls.CHANGING.intersection(words):
            return False
        name, rest = words[0].rsplit('/', 1)[-1], words[1:]
        if name == 'git':
            return bool(rest) and rest[0] in cls.GIT_READERS
        return name in cls.READERS
