"""`LocalAgentRunner` — the agent, on this machine.

The runner we have. It talks to the `claude-code` sidecar over the
shared filesystem, which is why it can be handed a path at all, and it
is the half this design expects to replace with a container.

Everything about that arrangement is confined here: the sidecar hop,
the write-mode request, and the spend the run is billed against. The
rest of the package knows only `AgentRunner`.
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any, Iterator

from services.developer.claude_code.client import ClaudeCode
from services.developer.claude_code.inbox import SessionInbox
from services.developer.github.repository import Repository
from services.developer.sessions import AgentSession
from services.developer.spend import Spend
from services.developer.implement.handoff import RunHandoff
from services.developer.implement.patch import RunPatch
from services.developer.implement.runner import AgentRunner

__all__ = ['LocalAgentRunner']

logger = logging.getLogger(__name__)


class LocalAgentRunner(AgentRunner):
    def __init__(
        self,
        *,
        tree: Path,
        spend: Spend | None = None,
        agent: ClaudeCode | None = None,
        inbox: SessionInbox | None = None,
        session: AgentSession | None = None,
    ) -> None:
        self._tree = tree
        self._session = session
        self._spend = spend or Spend()
        self._agent = agent or ClaudeCode()
        self._inbox = inbox

    def watch(self, *, prompt: str, target: Any = None) -> Iterator[dict[str, Any]]:
        summary = yield from self._steps(prompt=prompt)
        return RunHandoff(
            patch=RunPatch(Repository(self._tree).pending_diff()),
            summary=summary,
        )

    def _steps(self, *, prompt: str) -> Any:
        """The agent's own steps, and what it said at the end.

        Its `done` is swallowed rather than passed on, which is the
        whole reason this is not a plain `yield from`. `ClaudeCode`
        ends its stream with one, and whoever is following this stops
        at the first `done` they see — so letting the agent's through
        ended the run the moment it stopped typing, with the patch,
        the commit and the pull request still ahead of it and the
        generator abandoned where it stood.

        The agent finishing is a step in this run, not the end of it.
        """
        summary = ''
        for event in self._agent.watch(
            cwd=self._tree,
            # The tree is one of `RunWorkspace`'s, which is the only
            # place the sidecar will grant a pen.
            write=True,
            prompt=prompt,
            inbox=self._inbox,
            session=self._session,
            **self._spend.kwargs,
        ):
            if event.get('kind') == 'done':
                summary = (event.get('text') or '').strip()
                continue
            yield event
        return summary
