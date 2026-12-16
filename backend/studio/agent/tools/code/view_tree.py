"""`view_tree` — chat-time tool. Returns an ASCII tree of the user's
codebase scoped to a subpath, so the agent can orient before reading.
"""

from __future__ import annotations

from pathlib import Path
from typing import ClassVar

from pydantic import Field

from apps.projects.services.codebase_paths import CodebasePaths

from studio.agent.tools.base import StudioContext, ToolArguments, ToolResult, checked
from studio.agent.tools.code.support import CodebaseTool

__all__ = ['ViewTreeTool']

MAX_ENTRIES = 400


class ViewTreeTool(CodebaseTool):
    name: ClassVar[str] = 'view_tree'
    description: ClassVar[str] = (
        'Return a compact ASCII tree of the user\'s codebase starting '
        'at a subpath. Use this to orient before reading specific '
        'files. Skips noise directories (node_modules, .git, build '
        'outputs, caches). `path` is relative to the repo root and '
        'defaults to "."; `max_depth` defaults to 3.'
    )

    class Arguments(ToolArguments):
        path: str = ''
        max_depth: int = Field(default=3, ge=1, le=6)

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        root = found.data['root']
        start = CodebasePaths.within(root, args.path)
        if start is None or not start.exists():
            return ToolResult.refused('not_found', 'Path is outside the repo or missing.')
        if not start.is_dir():
            return ToolResult.refused('not_a_directory', f'{args.path!r} is a file.')
        lines: list[str] = [CodebasePaths.label(root, start) or '.']
        entries = 0
        truncated = False
        for line in self._walk(start, prefix='', depth=0, max_depth=args.max_depth):
            lines.append(line)
            entries += 1
            if entries >= MAX_ENTRIES:
                truncated = True
                lines.append('  … [truncated]')
                break
        return ToolResult.ok(tree='\n'.join(lines), entries=entries, truncated=truncated)

    def _walk(
        self,
        path: Path,
        *,
        prefix: str,
        depth: int,
        max_depth: int,
    ):
        if depth >= max_depth:
            return
        try:
            children = sorted(
                path.iterdir(),
                key=lambda p: (not p.is_dir(), p.name.lower()),
            )
        except OSError:
            return
        children = [
            c for c in children
            if not (c.is_dir() and c.name in CodebasePaths.SKIP_DIRS)
            and not c.name.startswith('.')
        ]
        for idx, child in enumerate(children):
            is_last = idx == len(children) - 1
            branch = '└── ' if is_last else '├── '
            suffix = '/' if child.is_dir() else ''
            yield f'{prefix}{branch}{child.name}{suffix}'
            if child.is_dir():
                next_prefix = prefix + ('    ' if is_last else '│   ')
                yield from self._walk(
                    child,
                    prefix=next_prefix,
                    depth=depth + 1,
                    max_depth=max_depth,
                )
