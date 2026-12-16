"""`DockerEngine` — containers, via the official Docker SDK.

Talks to the daemon socket over HTTP rather than shelling out. There
is no `docker` binary in this image and adding one to reach a daemon
we can already speak to would be the worse trade.

This is the implementation that needs the socket mounted, which is
root-equivalent on the host. That is precisely why it is one small
class behind `ContainerEngine`: the intended production shape is a
launcher service holding the socket so nothing else does, and a
Kubernetes engine is a sibling of this file rather than a rewrite of
anything above it. See `docs/ephemeral-run-sandbox.md`.

Everything Docker-shaped is confined here, and it is worth naming what
that turned out to be: joining a network, bind-mounting the tree, and
addressing a container by its name. All three are things Kubernetes
does differently, and none of them appear above this file.
"""

from __future__ import annotations

import logging
import os
from typing import Any

from services.developer.container.engine import ContainerEngine
from services.developer.container.errors import ContainerError
from services.developer.container.handle import ContainerHandle
from services.developer.container.ref import ID_LABEL, OWNER_LABEL, OWNER_VALUE, SandboxRef
from services.developer.container.spec import WORKSPACE, ContainerSpec
from services.developer.container.stats import ContainerStats

__all__ = ['DockerEngine']

logger = logging.getLogger(__name__)

#: The network the sandbox joins, which has to be one the worker can
#: resolve names on. A Docker fact, read here rather than carried
#: through the spec, because Kubernetes has no answer to this question
#: and should not be asked it.
NETWORK_VAR = 'AGENT_SANDBOX_NETWORK'



class DockerEngine(ContainerEngine):
    def __init__(
        self,
        client: Any = None,
        *,
        network: str = '',
    ) -> None:
        self._client = client
        self._network = network or os.environ.get(NETWORK_VAR, '')

    # ── the interface ──────────────────────────────────────────────

    def create(self, spec: ContainerSpec) -> ContainerHandle:
        if not spec.image:
            # Here rather than a layer up, because this is the engine
            # the answer matters to. A launcher decides the image from
            # the role it is given, so demanding one there would be
            # asking a caller for something nobody reads — and the
            # daemon's own complaint about a blank image is a puzzling
            # parse error about a name.
            raise ContainerError(
                'this engine needs an image; the caller supplies one',
            )
        try:
            if spec.disk:
                # Made here, with the labels, so `disks` can find it:
                # one Docker makes by itself when mounting has none.
                # Answers the existing volume when there is one.
                self.client.volumes.create(name=spec.disk, labels=dict(spec.labels))
            container = self.client.containers.run(
                spec.image, detach=True, **self.run_options(spec),
            )
        except Exception as exc:
            raise ContainerError(self._reason(exc)) from exc
        return ContainerHandle(
            id=container.id,
            name=spec.name,
            # A container's name is its hostname on a user-defined
            # network, which is what makes this resolvable at all.
            endpoint=f'http://{spec.name}:{spec.port}',
        )

    def remove(self, handle: ContainerHandle) -> None:
        try:
            self.client.containers.get(handle.id).remove(force=True, v=True)
        except Exception as exc:
            # Reported and swallowed. This runs in a `finally`, the
            # sweeper collects whatever it misses, and a failed
            # cleanup must not become the outcome of the work it was
            # cleaning up after.
            logger.warning(
                'container: could not remove %s — %s',
                handle.name, self._reason(exc),
            )

    def run_in(
        self,
        handle: ContainerHandle,
        argv: list[str],
        *,
        timeout: int = 600,
    ) -> tuple[int, str]:
        try:
            result = self.client.containers.get(handle.id).exec_run(
                # Separated, not merged. Some of what this runs
                # produces a patch, and git's chatter on stderr would
                # land in the middle of it — a diff with a progress
                # line through it is a corrupt diff.
                argv, demux=True,
            )
        except Exception as exc:
            raise ContainerError(
                f'could not run {argv[0]} in {handle.name}: '
                f'{self._reason(exc)}',
            ) from exc

        out, err = self._streams(result.output)
        if result.exit_code != 0:
            # Why it failed is on stderr, and falling back to stdout
            # covers the commands that report failure there instead.
            return result.exit_code, err or out
        # Not stripped. A patch has to keep its trailing newline —
        # without it `git apply` answers "corrupt patch at line N",
        # which says nothing about the newline.
        return result.exit_code, out

    @staticmethod
    def _streams(output: Any) -> tuple[str, str]:
        """stdout and stderr, whichever shape the SDK handed back."""
        if isinstance(output, tuple):
            out, err = output
        else:
            out, err = output, b''
        return (
            (out or b'').decode('utf-8', 'replace'),
            (err or b'').decode('utf-8', 'replace'),
        )

    def logs(self, handle: ContainerHandle, *, tail: int = 50) -> str:
        """What it printed. The only way to find out why a container
        that never came up did not, and worth reading before it is
        removed."""
        try:
            raw = self.client.containers.get(handle.id).logs(tail=tail)
        except Exception:
            return ''
        return raw.decode('utf-8', 'replace').strip() if raw else ''

    def stats(self, handle: ContainerHandle) -> ContainerStats:
        try:
            container = self.client.containers.get(handle.id)
            raw = container.stats(stream=False)
        except Exception as exc:
            raise ContainerError(
                f'could not read the stats of {handle.name}: {self._reason(exc)}',
            ) from exc
        nano = (container.attrs.get('HostConfig') or {}).get('NanoCpus') or 0
        return ContainerStats.from_docker(raw, cpus=nano / 1_000_000_000)

    def find(self, label: str, value: str) -> list[ContainerHandle]:
        try:
            found = self.client.containers.list(
                all=True, filters={'label': f'{label}={value}'},
            )
        except Exception as exc:
            # Raised, not swallowed. An empty list means "nothing is
            # running", and a caller deciding what to remove cannot be
            # handed that when the truth is "nobody answered".
            raise ContainerError(
                f'could not list containers: {self._reason(exc)}',
            ) from exc
        return [
            ContainerHandle(
                id=one.id,
                name=one.name,
                labels=tuple((one.labels or {}).items()),
            )
            for one in found
        ]

    # ── pure ───────────────────────────────────────────────────────

    def run_options(self, spec: ContainerSpec) -> dict[str, Any]:
        """Every Docker keyword for one container.

        Separate from running it so the interesting half is a function
        of its input: what is mounted, what is capped and what it is
        called are all assertable without a daemon.
        """
        options: dict[str, Any] = {
            'name': spec.name,
            'environment': {
                **dict(spec.env),
                **({'SIDECAR_TOKEN': spec.sidecar_token} if spec.sidecar_token else {}),
            },
            'labels': dict(spec.labels),
            # Nothing inside needs to become root, and a process
            # running code out of a repository we do not control is
            # exactly the one to refuse it to.
            'security_opt': ['no-new-privileges'],
            # Docker counts CPU in billionths. `cpu_quota` would be
            # the same cap expressed against a period we would then
            # also have to set.
            'nano_cpus': int(spec.cpus * 1_000_000_000),
            'mem_limit': f'{spec.memory_mb}m',
        }
        if spec.disk:
            options['volumes'] = {spec.disk: {'bind': WORKSPACE, 'mode': 'rw'}}
        if self._network:
            options['network'] = self._network
        return options

    def disks(self, *, sized: bool = True) -> dict[str, int]:
        try:
            if not sized:
                listed = self.client.volumes.list(filters={'label': f'{OWNER_LABEL}={OWNER_VALUE}'})
                return {(one.attrs.get('Labels') or {}).get(ID_LABEL, ''): 0 for one in listed}
            found = self.client.df().get('Volumes') or []
        except Exception as exc:
            raise ContainerError(f'could not list volumes: {self._reason(exc)}') from exc
        return {
            (one.get('Labels') or {}).get(ID_LABEL, ''): max(int((one.get('UsageData') or {}).get('Size') or 0), 0)
            for one in found if (one.get('Labels') or {}).get(OWNER_LABEL) == OWNER_VALUE
        }

    def archive_disk(self, ref_id: str, *, part_urls: list[str], key: bytes, part_bytes: int) -> list[str]:
        # The stream is the launcher's: this engine, for development without
        # one, keeps suspended boxes on its server until they expire.
        raise ContainerError('moving a sandbox to the bucket needs the launcher')

    def install_toolchains(self, specs: list[str]) -> list[str]:
        # Nothing shared without the launcher: each box installs its own.
        return []

    def restore_disk(self, ref_id: str, *, url: str, key: bytes) -> None:
        raise ContainerError('moving a sandbox to the bucket needs the launcher')

    def remove_disk(self, ref_id: str) -> None:
        name = SandboxRef(id=ref_id).disk_name
        try:
            self.client.volumes.get(name).remove(force=True)
        except Exception as exc:
            logger.warning('container: could not remove volume %s — %s', name, self._reason(exc))

    @staticmethod
    def _reason(exc: Exception) -> str:
        return (str(exc).strip() or type(exc).__name__)[:300]

    # ── the effect boundary ────────────────────────────────────────

    @property
    def client(self) -> Any:
        """The SDK client, made on first use.

        Lazy for two reasons: importing `docker` at module scope makes
        the whole package unimportable wherever the dependency is not
        installed yet, and connecting at import time turns a missing
        socket into a failure to start rather than a failure to run a
        sandbox.
        """
        if self._client is None:
            try:
                import docker
            except ImportError as exc:
                raise ContainerError(
                    'the docker package is not installed in this image',
                ) from exc
            try:
                self._client = docker.from_env()
            except Exception as exc:
                raise ContainerError(
                    f'cannot reach the docker daemon: {self._reason(exc)}',
                ) from exc
        return self._client
