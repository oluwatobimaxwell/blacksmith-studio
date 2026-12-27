"""`CommandOutputs` — which tool results are shown, and which never leave the run."""
from __future__ import annotations

import json

from services.claude_code.server.card_tools import app_tool_of, artifact_tool_of, preview_tool_of, testing_tool_of
from services.claude_code.server.events import TOOL, TOOL_RESULT, AgentEvent

__all__ = ['CommandOutputs']

#: The tool whose output the person watching may read.
COMMAND_TOOL = 'Bash'

#: The end of a command's output is what says how it went.
MAX_OUTPUT_CHARS = 64_000


class CommandOutputs:
    """A command's output is what the person watching a run opens a step
    to see: the test run, the install, the failure. Every other tool's
    result is the repository's own content — a file read, a search — and
    belongs in the agent's context, not in our logs, so it is dropped
    here before any sink sees it."""

    def __init__(self) -> None:
        self._commands: set[str] = set()
        #: The calls of a card's tool rather than a command: a failed one was refused by the app.
        self._cards: set[str] = set()

    def shape(self, event: AgentEvent) -> AgentEvent:
        if event.kind == TOOL and self._is_shown(event.detail.get('name') or ''):
            self._commands.add(event.detail.get('id') or '')
            if event.detail.get('name') != COMMAND_TOOL:
                self._cards.add(event.detail.get('id') or '')
        elif event.kind == TOOL_RESULT:
            output = event.detail.pop('output', '')
            if output and event.detail.get('id') in self._commands:
                refused = bool(event.detail.get('failed')) and event.detail.get('id') in self._cards
                event.detail['output'] = self._kept(output, refused=refused)
        return event

    @staticmethod
    def _kept(output: str, *, refused: bool) -> str:
        """What is kept of a result: a card tool's refusal as the record its card reads, `ok` false with why; else the
        output's end."""
        if refused:
            return json.dumps({'ok': False, 'message': output[:MAX_OUTPUT_CHARS]})
        return output[-MAX_OUTPUT_CHARS:]

    @staticmethod
    def _is_shown(name: str) -> bool:
        """A command's, and what a step of getting the work showing in Previews answered: the deploy, the servers and
        the site; which artifact was written; whether an app was made or opened; and what testing the work found. Never the repository's content."""
        return name == COMMAND_TOOL or any(of(name) is not None for of in (preview_tool_of, artifact_tool_of, app_tool_of, testing_tool_of))
