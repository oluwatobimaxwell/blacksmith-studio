"""`AgentRunner` — whatever actually writes the code.

One method, and its shape is the contract the rest of the run is built
on: given a tree and an instruction, emit an event per step and end by
handing back a `RunHandoff`.

It exists as an interface for one reason. Today the agent runs beside
us, over an HTTP hop to a sidecar that shares our filesystem. The
intention is that it runs in a container of its own, holding one
repository and no credential, reachable only through a run API. That
is a different implementation of this method and nothing else — which
is only true if the method is written down first.

Note what the signature refuses to mention: no checkout, no branch, no
remote, no credential — and, since the tree moved inside the
container, not even a directory. A runner is handed an instruction and
returns a diff. It cannot push because it is never told where to.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any, Iterator

__all__ = ['AgentRunner']


class AgentRunner(ABC):
    #: Clones, continues and pushes the branch itself, so the run keeps
    #: no trees of its own on this side.
    pushes: bool = False

    @abstractmethod
    def watch(self, *, prompt: str, target: Any = None) -> Iterator[dict[str, Any]]:
        """Do the work, yielding one event per step.

        A generator that *returns* `RunHandoff` as well as yielding,
        so a caller writes `handoff = yield from runner.watch(...)`
        and gets both the live stream and the result from one call.

        The events are the sidecar's own shape — `tool`, `log`, `text`
        — because they end up in front of somebody watching a ticket,
        and they should not be able to tell which half of the run
        produced any given line.

        `target` is where the work is headed, for a runner that pushes
        for itself (`pushes`). A runner that hands back a patch ignores it.

        Implementations do not raise for a run that went badly. An
        agent that wrote nothing returns an empty patch, which is an
        outcome the caller reports rather than an error it handles.
        """
        raise NotImplementedError
