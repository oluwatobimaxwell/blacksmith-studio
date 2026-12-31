"""`ProgressLine` — one line of plain English for a sidecar step.

Says what is being looked at, not which tool is doing it: the reader
is being kept company, not shown a trace.
"""

from __future__ import annotations

import re
from typing import Any

__all__ = ['ProgressLine']

#: Enough to recognise a path or a pattern, short enough to stay on
#: one line next to the prose around it.
MAX_DETAIL_CHARS = 60

#: The argument that says what a step is about, in the order to look for
#: them. A tool's arguments arrive in whatever order it declares them, and
#: an edit's first one can be `replace_all=False`.
SUBJECT_KEYS = ('file_path', 'filePath', 'notebook_path', 'pattern', 'command', 'url', 'query', 'target', 'task', 'path')

#: A path is only worth a line whole: cut short, it loses the file's name.
PATH_KEYS = ('file_path', 'filePath', 'notebook_path', 'path')

_ARGUMENT = re.compile(r'(?:^|, )([a-zA-Z_]+)=')

#: Where the sidecar mounts the shared volume. Paths in its tool
#: summaries are absolute and start here, in one of three shapes.

#: A sandbox's own tree. Fixed, because the container holds exactly
#: one job and never has to name which.
SANDBOX_TREE = '/workspace/.worktrees/job/tree'

#: A throwaway tree on a shared machine: the project, then the tree.
LOCAL_TREE = re.compile(r'/workspace/\.worktrees/[^/\s]+/[^/\s]+/?')

#: The project's checkout itself.
CHECKOUT = re.compile(r'/workspace/[^/\s]+/?')

_VERBS = {
    'Read': 'reading',
    'Grep': 'searching for',
    'Glob': 'looking for',
    # Asking a language server where a name is defined or used: following the code, not reading it all.
    'LSP': 'tracing',
    # A command may install, test or commit, not only look: "running"
    # says what it is doing without guessing which.
    'Bash': 'running',
    # A run that writes says so. Without these an edit read as
    # "looking at users.py" while it was rewriting it, which is the
    # one thing a progress line must not get wrong.
    'Write': 'writing',
    'Edit': 'editing',
    'MultiEdit': 'editing',
    'NotebookEdit': 'editing',
}


#: The CLI loading the schemas of tools it holds back until needed, such as a connector's: nothing the work did.
TOOL_SEARCH = 'ToolSearch'

#: The CLI loading one of the plugin's skills, by `plugin:name`.
SKILL_TOOL = 'Skill'


class ProgressLine:
    @classmethod
    def describe(cls, event: dict[str, Any]) -> str:
        """A line for a step, or '' for a step not worth interrupting
        the line for."""
        if event.get('kind') != 'tool':
            return ''
        from services.claude_code.server.card_tools import TASK_TOOLS

        name = event.get('name') or ''
        # The task list is shown whole, as its own checklist: its calls are never lines.
        if name == TOOL_SEARCH or name in TASK_TOOLS:
            return ''
        if name == SKILL_TOOL:
            return cls._skill(event.get('summary') or '')
        detail = cls._detail(event.get('summary') or '')
        verb = _VERBS.get(name, 'looking at')
        return f'{verb} {detail}' if detail else 'looking through the code'

    @classmethod
    def _skill(cls, summary: str) -> str:
        """A skill taken up, by its own name without its plugin's, which the chat shows as the skill rather than as
        something read."""
        arguments = cls._arguments(summary)
        name = (arguments.get('skill') or next(iter(arguments.values()), '')).strip().rpartition(':')[2]
        return f'using the skill `{name}`' if name else ''

    @classmethod
    def _detail(cls, summary: str) -> str:
        """The value of the argument that says what the step is about —
        a path, a pattern, a command — or the first one when none of
        those is there. A path is kept whole; anything else is cut short.

        Tool summaries arrive as `key=value, key=value`, and a value can
        itself hold `, `, so they are split on the keys rather than on
        the commas."""
        arguments = cls._arguments(summary)
        key = next((name for name in SUBJECT_KEYS if name in arguments), None)
        if key is None:
            key, value = next(iter(arguments.items()), ('', summary))
        else:
            value = arguments[key]
        value = cls._repo_relative(value.strip())
        if key not in PATH_KEYS and len(value) > MAX_DETAIL_CHARS:
            value = value[:MAX_DETAIL_CHARS] + '…'
        return f'`{value}`' if value else ''

    @staticmethod
    def _arguments(summary: str) -> dict[str, str]:
        """`key=value, key=value` as a dict, in order."""
        found = list(_ARGUMENT.finditer(summary))
        return {
            match.group(1): summary[match.end():found[i + 1].start() if i + 1 < len(found) else len(summary)]
            for i, match in enumerate(found)
        }

    @classmethod
    def _repo_relative(cls, value: str) -> str:
        """Paths come back absolute and rooted at whichever tree the
        agent is working in. None of that prefix means anything to the
        person reading — it is our bookkeeping, and in a sandbox it is
        the literal words `.worktrees/job/tree` — so all three shapes
        are dropped.

        Replaced everywhere rather than split on. Half of what arrives
        here is a shell command with a path in the middle of it, and
        taking the tail after the first match turned
        `find /workspace/…/frontend -type f` into `frontend -type f`
        only by luck — a command naming two paths came out as
        nonsense, and one naming the tree twice lost its first half.

        Most specific first: a sandbox tree is a worktree, and a
        worktree is under the workspace, so a looser pattern run early
        would eat the segment the tighter one needed.
        """
        cleaned = value.replace(f'{SANDBOX_TREE}/', '')
        cleaned = cleaned.replace(SANDBOX_TREE, '')
        cleaned = LOCAL_TREE.sub('', cleaned)
        cleaned = CHECKOUT.sub('', cleaned)
        # A path taken out of the middle of a command leaves the gap
        # it was sitting in.
        cleaned = re.sub(r'\s{2,}', ' ', cleaned)
        # Empty when the path *was* the tree's root. The caller falls
        # back to saying nothing in particular, which beats naming a
        # directory the reader has never seen.
        return cleaned.strip()