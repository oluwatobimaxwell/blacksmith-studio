"""`ContainerEngine` — whatever actually runs containers.

Six verbs for containers, and they are the whole surface: make one,
run something in it, read what it printed, read what it is using, find
them, take one away. Four for the volume a box keeps its work on, which
outlives its container: list them, delete one, move one to the bucket and
back. One for the toolchains every box on a server shares: install
some. Everything
above this layer is written against those and not against Docker.

The interface exists because the answer to "what runs the container"
is expected to change and the callers are not. Today it is the Docker
daemon on this node. The same four verbs describe a Swarm one-shot
service, a Kubernetes Job, or a launcher service holding the socket
so that nothing else has to — see `docs/ephemeral-run-sandbox.md`.

Implementations raise `ContainerError` and nothing else. A caller
deciding what to do about a container it could not start should not
have to know which client library was underneath.
"""

from __future__ import annotations

from abc import ABC, abstractmethod

from services.developer.container.handle import ContainerHandle
from services.developer.container.spec import ContainerSpec
from services.developer.container.stats import ContainerStats

__all__ = ['ContainerEngine']


class ContainerEngine(ABC):
    #: Whether it can move a volume to a bucket and back, which only the
    #: launcher does: without it, nothing is archived or started from a base.
    moves_disks = False

    @classmethod
    def default(cls) -> 'ContainerEngine':
        """Whichever engine this deployment has.

        The presence of a launcher URL is the switch, rather than a
        setting somebody could turn on without the service being
        there: if something is listening, ask it; if nothing is, talk
        to the daemon directly, which only works where the socket has
        been mounted deliberately.

        Imported here rather than at module scope because each engine
        imports this one.
        """
        import os

        from services.developer.container.docker_engine import DockerEngine
        from services.developer.container.launcher_engine import URL_VAR, LauncherEngine

        if os.environ.get(URL_VAR, '').strip():
            return LauncherEngine()
        return DockerEngine()

    @abstractmethod
    def create(self, spec: ContainerSpec) -> ContainerHandle:
        """Start a container and answer with a handle to it.

        Returns as soon as the container is running, which is not the
        same as ready: whatever is inside still has to start. Waiting
        for that is `AgentSandbox`'s job, because what "ready" means
        belongs to the thing running rather than to the engine.
        """
        raise NotImplementedError

    @abstractmethod
    def remove(self, handle: ContainerHandle) -> None:
        """Take it away, running or not.

        Never raises. This is called from a `finally`, and a cleanup
        that can fail the run it was cleaning up after is worse than a
        container left behind, which the sweeper collects.
        """
        raise NotImplementedError

    @abstractmethod
    def run_in(
        self,
        handle: ContainerHandle,
        argv: list[str],
        *,
        timeout: int = 600,
    ) -> tuple[int, str]:
        """Run a command inside a container that is already up, and
        answer with its exit code and its output.

        Here rather than on `AgentSandbox` because every runtime has
        it and each spells it differently — `docker exec`, a
        Kubernetes `exec` subresource. What it is *for* is getting a
        tree into a container that has no share with the host: the
        container clones from a read-only mount of the checkout into
        its own filesystem, and after that nothing it works on is
        shared with anything.

        Not a way to run the repository's own code. The argv is ours,
        built here, never anything a repository supplied.
        """
        raise NotImplementedError

    @abstractmethod
    def logs(self, handle: ContainerHandle, *, tail: int = 50) -> str:
        """What it printed. The only way to find out why a container
        that never came up did not, and worth having before it is
        removed."""
        raise NotImplementedError

    @abstractmethod
    def stats(self, handle: ContainerHandle) -> ContainerStats:
        """What it is using now: CPU, memory, network and processes.

        Raises `ContainerError` when it could not be read.
        """
        raise NotImplementedError

    @abstractmethod
    def find(self, label: str, value: str) -> list[ContainerHandle]:
        """Every container carrying this label, with its own labels
        on it.

        A search rather than a "remove everything matching", because
        the caller has to be able to tell a stray from a container
        that is busy. Removing every sandbox is indistinguishable
        from killing the run next door, and that is not a decision an
        engine has the information to make.

        Raises `ContainerError` when the runtime could not be asked.
        An empty list is an answer — "nothing is running" — and a
        caller about to decide what to remove must not be handed it
        when the truth is that nobody replied. Read that way, a
        reconciler run from a process that cannot reach the daemon
        concludes every container is gone and marks live work lost.
        """
        raise NotImplementedError

    @abstractmethod
    def disks(self, *, sized: bool = True) -> dict[str, int]:
        """Every box volume on this runtime: its row id, and its bytes, or
        0 for each when not `sized`, which spares the runtime reading every
        file of every volume.

        Raises `ContainerError` when the runtime could not be asked, for
        the reason `find` does: an empty list would read as nothing to
        keep.
        """
        raise NotImplementedError

    @abstractmethod
    def remove_disk(self, ref_id: str) -> None:
        """Delete the volume of row `ref_id`, and with it the box's work.

        Never raises, as `remove` doesn't: the reconciler collects a
        volume left behind.
        """
        raise NotImplementedError

    @abstractmethod
    def archive_disk(self, ref_id: str, *, part_urls: list[str], key: bytes, part_bytes: int) -> list[str]:
        """Stream the volume of row `ref_id`, packed and sealed with `key`,
        to `part_urls` (a signed URL per part of a multipart upload) in parts
        of `part_bytes`, and answer each part's ETag. The volume is kept.

        Raises `ContainerError` when it could not be moved.
        """
        raise NotImplementedError

    @abstractmethod
    def install_toolchains(self, specs: list[str]) -> list[str]:
        """Install `specs` (`name@version`, as mise names them) into the
        toolchains every box on this runtime shares, answering which it took;
        a box installs the rest for itself.

        Raises `ContainerError` when the install failed.
        """
        raise NotImplementedError

    @abstractmethod
    def restore_disk(self, ref_id: str, *, url: str, key: bytes) -> None:
        """Stream an archive from `url` (a signed GET), opened with `key`,
        into a fresh volume for row `ref_id`.

        Raises `ContainerError` when it could not, leaving no volume.
        """
        raise NotImplementedError
