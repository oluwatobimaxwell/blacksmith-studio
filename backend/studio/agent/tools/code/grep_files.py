"""`grep_files` — chat-time tool. Searches the user's codebase for a
substring, returning up to 80 matching lines as path:lineno: text.

Shells out to `grep` because it handles binary skipping, large trees,
and line numbers cleanly. Constrained to the project's clone.
"""

from __future__ import annotations

import subprocess
from typing import ClassVar

from pydantic import Field

from apps.projects.services.codebase_paths import CodebasePaths

from studio.agent.tools.base import StudioContext, ToolArguments, ToolResult, checked
from studio.agent.tools.code.support import CodebaseTool

__all__ = ['GrepFilesTool']

MAX_MATCHES = 80
GREP_TIMEOUT_SECONDS = 15


class GrepFilesTool(CodebaseTool):
    name: ClassVar[str] = 'grep_files'
    description: ClassVar[str] = (
        'Search file contents in the user\'s codebase for a substring '
        '(case-sensitive, fixed string by default). Returns up to 80 '
        'matching lines as `<path>:<line_no>: <text>`. Use this to '
        'find where a concept lives before reading specific files.'
    )

    class Arguments(ToolArguments):
        pattern: str = Field(min_length=1, max_length=200)
        path: str = ''
        ignore_case: bool = False

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        root = found.data['root']
        scope = CodebasePaths.within(root, args.path)
        if scope is None or not scope.exists():
            return ToolResult.refused('not_found', 'Search path is outside the repo.')
        cmd = ['grep', '-rIFn', '--max-count=10', *self._exclude_args()]
        if args.ignore_case:
            cmd.append('-i')
        cmd.extend(['-e', args.pattern, str(scope)])
        try:
            result = subprocess.run(cmd, capture_output=True, timeout=GREP_TIMEOUT_SECONDS)
        except subprocess.TimeoutExpired:
            return ToolResult.refused('timeout', f'grep timed out after {GREP_TIMEOUT_SECONDS}s.')
        # grep returns 1 when there are no matches — that's not an error.
        if result.returncode not in (0, 1):
            return ToolResult.refused('grep_error', result.stderr.decode('utf-8', errors='replace').strip()[:200])
        lines: list[str] = []
        for raw in result.stdout.splitlines():
            lines.append(raw.decode('utf-8', errors='replace').replace(str(root) + '/', '', 1))
            if len(lines) >= MAX_MATCHES:
                break
        return ToolResult.ok(matches=lines, count=len(lines), truncated=len(lines) >= MAX_MATCHES)

    @staticmethod
    def _exclude_args() -> list[str]:
        return [flag for skip in CodebasePaths.SKIP_DIRS for flag in ('--exclude-dir', skip)]
