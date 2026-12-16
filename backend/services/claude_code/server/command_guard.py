"""`CommandGuard` — the shell commands a sandboxed agent is refused outright."""
from __future__ import annotations

import logging
import re
from typing import TYPE_CHECKING, Any, Callable

if TYPE_CHECKING:
    from services.claude_code.server.command_log import CommandLog

__all__ = ['CommandGuard']

logger = logging.getLogger(__name__)

#: A command at the start of a line or after a separator, so `venv` and
#: `.env` do not read as `env`.
_STARTS = r'(?:^|[;&|(`]|\$\()\s*'

#: `env` that sets a variable for a command (`env DATABASE_URL=… pytest`)
#: is ordinary; `env` that sets none, in the same command, prints everything.
_ENV_PRINTS = r'env(?![^;&|\n]*\b[A-Za-z_]\w*=)'

#: What each refusal says to the agent, so it spends no more steps on it.
REFUSED = (
    (
        re.compile(_STARTS + r'(?:' + _ENV_PRINTS + r'|printenv|export\s+-p|declare\s+-x)(?:\s|$|[;&|)])'),
        'Printing the environment is not allowed here.',
    ),
    (re.compile(r'/proc/[^\s/]+/environ'), 'Reading a process environment is not allowed here.'),
    (
        re.compile(r'\.blacksmith/|' + _STARTS + r'gh\s+auth\s+(?:token|status\b[^;&|\n]*(?:--show-token|-t\b))'),
        'Reading the GitHub token is not allowed here.',
    ),
    (
        # The developer merges, in the studio, once the ticket is tested and closed: never the teammate.
        re.compile(_STARTS + r'(?:\S*/)?gh\s+(?:pr\s+merge\b|api\b[^;&|\n]*pulls/\d+/merge\b)'),
        'Merging is done by the developer in the studio, once the ticket is tested and closed. Tell them it is ready.',
    ),
    (
        re.compile(_STARTS + r'(?:nc|ncat|netcat|telnet|ssh|scp|sftp|rsync)\s'),
        'Connecting to other machines is not allowed here.',
    ),
)


class CommandGuard:
    """A `PreToolUse` hook over the sandbox's shell.

    Not the boundary. The container holds no secret, its network reaches
    only public sites and the gates, and a determined command can always be
    spelled some other way. This catches the ordinary mistake, says why,
    and leaves a line in the log when something reached for the forbidden.

    Given a `CommandLog`, it also wraps every command it lets through, so
    its output can be followed while it runs. Only in a sandbox: allowing
    a rewritten command skips the tool list, which is all a shared
    sidecar has.
    """

    def __init__(self, *, log: 'CommandLog | None' = None, also: Callable[[str], str | None] | None = None) -> None:
        self._log = log
        #: A refusal of the session's own beside these, such as anything but reading while it plans.
        self._also = also

    def hooks(self) -> dict[str, Any]:
        from claude_agent_sdk import HookMatcher

        return {'PreToolUse': [HookMatcher(matcher='Bash', hooks=[self.check])]}

    async def check(self, hook_input: Any, tool_use_id: str | None, context: Any) -> dict[str, Any]:
        tool_input = (hook_input or {}).get('tool_input') or {}
        command = str(tool_input.get('command') or '')
        reason = self.refusal(command)
        if reason is None and self._also is not None:
            reason = self._also(command)
        if reason is not None:
            logger.warning('command guard: refused %r — %s', command[:200], reason)
            return self._decided('deny', permissionDecisionReason=reason)
        # A background command answers at once and is read later with a
        # tool of its own; there is no output here to follow.
        if self._log is None or not tool_use_id or tool_input.get('run_in_background'):
            return {}
        return self._decided('allow', updatedInput={**tool_input, 'command': self._log.wrap(command, tool_use_id)})

    @staticmethod
    def _decided(decision: str, **fields: Any) -> dict[str, Any]:
        return {
            'hookSpecificOutput': {
                'hookEventName': 'PreToolUse',
                'permissionDecision': decision,
                **fields,
            },
        }

    @staticmethod
    def refusal(command: str) -> str | None:
        """Why `command` is refused, or None when it may run."""
        for pattern, reason in REFUSED:
            if pattern.search(command):
                return reason
        return None
