"""`list_dir` — chat-time tool. Flat listing of a single directory in
the user's codebase."""

from __future__ import annotations

from typing import Any, ClassVar

from apps.projects.services.codebase_paths import CodebasePaths

from studio.agent.tools.base import StudioContext, ToolArguments, ToolResult, checked
from studio.agent.tools.code.support import CodebaseTool

__all__ = ['ListDirTool']

MAX_ENTRIES = 200


class ListDirTool(CodebaseTool):
    name: ClassVar[str] = 'list_dir'
    description: ClassVar[str] = (
        'List entries in a directory of the user\'s codebase. Returns '
        'each entry with type (file | dir) and size in bytes for '
        'files. `path` is relative to the repo root and defaults '
        'to ".".'
    )

    class Arguments(ToolArguments):
        path: str = ''

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        root = found.data['root']
        target = CodebasePaths.within(root, args.path)
        if target is None or not target.exists():
            return ToolResult.refused('not_found', 'Path is outside the repo or missing.')
        if not target.is_dir():
            return ToolResult.refused('not_a_directory', 'That path is a file — use read_file.')
        try:
            children = sorted(target.iterdir(), key=lambda p: (not p.is_dir(), p.name.lower()))
        except OSError as exc:
            return ToolResult.refused('read_error', str(exc))
        entries: list[dict[str, Any]] = []
        for child in children:
            if child.name.startswith('.'):
                continue
            if child.is_dir() and child.name in CodebasePaths.SKIP_DIRS:
                continue
            if len(entries) >= MAX_ENTRIES:
                break
            row: dict[str, Any] = {'name': child.name, 'type': 'dir' if child.is_dir() else 'file'}
            if child.is_file():
                try:
                    row['size_bytes'] = child.stat().st_size
                except OSError:
                    row['size_bytes'] = None
            entries.append(row)
        return ToolResult.ok(entries=entries, total=len(entries))
