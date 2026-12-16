"""`read_file` — chat-time tool. Lets a developer agent open a
specific file from the user's connected repo to ground its answer.

Path is resolved against the project's clone on the shared workspace
volume; we never touch anything outside it.
"""

from __future__ import annotations

from typing import ClassVar

from apps.projects.services.codebase_paths import CodebasePaths

from studio.agent.tools.base import StudioContext, ToolArguments, ToolResult, checked
from studio.agent.tools.code.support import CodebaseTool

__all__ = ['ReadFileTool']

PER_FILE_CAP = 8_000


class ReadFileTool(CodebaseTool):
    name: ClassVar[str] = 'read_file'
    description: ClassVar[str] = (
        'Read a file from the user\'s connected codebase. Returns up '
        'to 8000 characters; anything beyond is truncated with a '
        'marker. `path` is relative to the repo root. Use this when '
        'you want to ground an answer in the actual code rather than '
        'guessing from the codebase summary.'
    )

    class Arguments(ToolArguments):
        path: str

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        root = found.data['root']
        target = CodebasePaths.within(root, args.path)
        if target is None or not target.exists():
            return ToolResult.refused('not_found', 'File is outside the repo or missing.')
        if target.is_dir():
            return ToolResult.refused('is_a_directory', 'That path is a directory — use list_dir or view_tree.')
        try:
            content = target.read_text(encoding='utf-8', errors='replace')
        except OSError as exc:
            return ToolResult.refused('read_error', str(exc))
        truncated = len(content) > PER_FILE_CAP
        if truncated:
            content = content[:PER_FILE_CAP] + f'\n\n… [truncated at {PER_FILE_CAP} chars]'
        return ToolResult.ok(path=args.path, content=content, truncated=truncated, bytes_on_disk=target.stat().st_size)
