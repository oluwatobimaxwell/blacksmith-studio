"""`ContainerSpec` — what to run, in terms no runtime owns.

Every field here is something all three candidate runtimes understand:
an image, a name, a tree to work in, environment, labels, and a
ceiling on what it may consume. Nothing in it is spelled the way any
particular one spells it.

That is deliberate, and it is the whole migration story. Docker wants
`--memory 4g` and a bind mount; Kubernetes wants `memory: 4Gi` and a
volume; a Swarm service wants `--limit-memory` and a mount spec. Those
are three spellings of the same two facts, so the facts live here and
the spelling lives in the engine.

What is deliberately *absent* is as important. No network: Docker
joins one, Kubernetes has a namespace and a Service instead, and a
caller should not have to know which. No mount: how a tree gets into
a container is the one thing that differs most between runtimes, so
the spec names the tree and the engine decides how it arrives.
"""

from __future__ import annotations

from dataclasses import dataclass, replace

__all__ = ['WORKSPACE', 'WORK_TREE', 'ContainerSpec']

#: Where the box's own volume is mounted: everything a run builds up
#: lives under it, and nothing outside it is kept when the box is
#: suspended. The sidecar resolves every path against this root too.
WORKSPACE = '/workspace'

#: Where the container's own working tree goes. On the box's own
#: volume, mounted into no other container: nothing the agent writes is
#: shared with the host or with another run, and it outlives the
#: container only while the box is suspended.
#:
#: Under `/workspace` because the sidecar resolves every path against
#: that root, and two levels under `.worktrees` because its own
#: containment check reads that depth to decide whether a write run is
#: over a throwaway tree or over somebody's checkout.
WORK_TREE = f'{WORKSPACE}/.worktrees/job/tree'

#: Where the Studio app a chat works on has its folder, `<APPS_DIR>/<the app's key>`: beside the tree, never in it,
#: and at the same depth under `.worktrees`, so the agent may write there too.
APPS_DIR = f'{WORKSPACE}/.worktrees/apps'

@dataclass(frozen=True)
class ContainerSpec:
    #: Empty by default, because this package cannot guess it: which
    #: image to run is a role in the caller's vocabulary resolving to
    #: a tag in the caller's registry. `AgentSandbox.over` refuses a
    #: spec that still has none.
    image: str = ''
    #: Set by `over`, from the row the container belongs to.
    name: str = ''
    #: The port the thing inside listens on.
    port: int = 8766
    env: tuple[tuple[str, str], ...] = ()
    #: What the agent inside answers to, and nothing else does. Every
    #: sandbox shares one network, so without it any sandbox could start
    #: runs in any other. Given to the container as `SIDECAR_TOKEN`.
    sidecar_token: str = ''
    #: How a stray is found later. A sandbox whose worker died leaves
    #: something behind that nothing else will ever ask about.
    labels: tuple[tuple[str, str], ...] = ()

    #: Neutral units, because the two runtimes disagree on the string.
    #: Docker reads `4g`, Kubernetes reads `4Gi`, and neither belongs
    #: in a caller.
    cpus: float = 2.0
    memory_mb: int = 4096

    #: The volume mounted at `WORKSPACE`, named by the row. Empty mounts
    #: nothing, for a container that keeps no work between runs.
    disk: str = ''

    #: Seconds to wait for what is inside to answer.
    ready_timeout: int = 60

    def labelled(self, **extra: str) -> 'ContainerSpec':
        """A copy carrying more labels. Immutable, so a caller adds
        context without reaching into an object somebody else holds."""
        return replace(self, labels=self.labels + tuple(extra.items()))

    def answering_to(self, token: str) -> 'ContainerSpec':
        """A copy whose agent answers only to `token`."""
        return replace(self, sidecar_token=token)

    def named(self, name: str) -> 'ContainerSpec':
        """A copy under one name."""
        return replace(self, name=name)

    def on_disk(self, disk: str) -> 'ContainerSpec':
        """A copy working on the volume `disk`."""
        return replace(self, disk=disk)
