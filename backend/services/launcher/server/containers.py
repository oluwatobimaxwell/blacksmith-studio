"""`Containers` — the only place this service touches the daemon.

Every method takes what a caller asked for and applies the policy in
`config` on top. Nothing here forwards a caller's value into the
daemon except the two that are safe to: a row id, which becomes a name
under a fixed prefix, and an argv, which the caller already had to be
trusted with because it is how a tree gets cloned.
"""
from __future__ import annotations

import logging
from typing import Any

from services.launcher.server.config import config
from services.launcher.server.errors import LauncherError
from services.launcher.server.image_freshness import ImageFreshness
from services.launcher.server.toolchains import Toolchains
from services.launcher.server.volumes import Volumes

logger = logging.getLogger(__name__)

__all__ = ['Containers', 'LauncherError']


class Containers:
    def __init__(self, client: Any = None) -> None:
        self._client = client
        #: The volumes the sandboxes keep their work on.
        self.volumes = Volumes(self)
        #: The toolchains they share.
        self.toolchains = Toolchains(self)

    # ── the verbs ──────────────────────────────────────────────────

    def create(self, *, ref: str, role: str, token: str = '') -> dict:
        image = config.image_for(role)
        if not image:
            raise LauncherError(f'no such role: {role}')
        if role == 'app-server' and not config.APP_SERVER_NETWORK:
            raise LauncherError('no network of their own for app backends: set APP_SERVER_NETWORK')

        name = config.name_for(ref)
        self.remove_named(name)
        self.ensure_image(image)
        try:
            keeps_work = role in config.KEEPS_WORK
            if keeps_work:
                self.volumes.create(ref)
            container = self.client.containers.run(
                image, detach=True, **self._options(name, ref, role, token, keeps_work=keeps_work),
            )
        except Exception as exc:
            raise LauncherError(self.reason(exc)) from exc
        return {
            'id': container.id,
            'name': name,
            'endpoint': f'http://{name}:8766',
        }

    def run_in(self, container_id: str, argv: list[str]) -> dict:
        container = self._ours(container_id)
        try:
            result = container.exec_run(self._bounded(argv), demux=True)
        except Exception as exc:
            raise LauncherError(self.reason(exc)) from exc
        out, err = self._streams(result.output)
        return {
            'code': result.exit_code,
            'output': out if result.exit_code == 0 else (err or out),
        }

    def logs(self, container_id: str, tail: int = 50) -> str:
        try:
            raw = self._ours(container_id).logs(tail=tail)
        except Exception:
            return ''
        return raw.decode('utf-8', 'replace').strip() if raw else ''

    def stats(self, container_id: str) -> dict:
        """Docker's own reading, and the CPU allowance to read it against."""
        container = self._ours(container_id)
        try:
            raw = container.stats(stream=False)
        except Exception as exc:
            raise LauncherError(self.reason(exc)) from exc
        nano = (container.attrs.get('HostConfig') or {}).get('NanoCpus') or 0
        return {'stats': raw, 'cpus': nano / 1_000_000_000}

    def find(self, label: str, value: str) -> list[dict]:
        """Only ever among our own.

        The owner label is added to whatever was asked for, so a
        caller cannot list or reach containers this service did not
        start — the host's own, for instance.
        """
        try:
            found = self.client.containers.list(
                all=True,
                filters={'label': [config.OWNER_LABEL, f'{label}={value}']},
            )
        except Exception as exc:
            logger.warning('launcher: could not list — %s', self.reason(exc))
            return []
        freshness = ImageFreshness(self.client)
        return [
            {'id': one.id, 'name': one.name,
             'labels': dict(one.labels or {}),
             'outdated': freshness.is_outdated(one)}
            for one in found
            if config.owns(one.labels)
        ]

    def remove(self, container_id: str) -> None:
        """Never raises. A caller removing something is usually
        cleaning up after a failure already."""
        try:
            self._ours(container_id).remove(
                force=True, v=True,
            )
        except Exception as exc:
            logger.warning(
                'launcher: could not remove %s — %s',
                container_id[:12], self.reason(exc),
            )

    def remove_named(self, name: str) -> None:
        """Clear anything left under this name by an earlier attempt,
        so a retry replaces rather than collides."""
        for found in self.find('name', name):
            self.remove(found['id'])
        try:
            self.client.containers.get(name).remove(force=True, v=True)
        except Exception:
            pass

    # ── policy ─────────────────────────────────────────────────────

    def ensure_image(self, image: str) -> None:
        """Have the image on this node before anything runs it.

        `containers.run` pulls a missing image itself, but it cannot be
        given a login, so a private image arrived at the registry
        anonymously and was refused as `unauthorized`. Pulled here
        instead, with `config.registry_auth()` — once per image, since
        the tag is the deploy's sha and every later sandbox finds it.
        """
        try:
            self.client.images.get(image)
            return
        except Exception:
            pass
        auth = config.registry_auth()
        logger.info(
            'launcher: pulling %s (%s)', image,
            'with registry login' if auth else 'anonymously',
        )
        try:
            self.client.images.pull(image, auth_config=auth)
        except Exception as exc:
            reason = self.reason(exc)
            if auth is None and 'unauthorized' in reason.lower():
                reason = (
                    f'{reason} — set {config.REGISTRY_USERNAME_VAR} and '
                    f'{config.REGISTRY_PASSWORD_VAR} on the launcher to '
                    f'pull a private image'
                )
            raise LauncherError(reason) from exc

    def _ours(self, container_id: str) -> Any:
        """The container, if this service started it.

        `find` was the only verb that filtered by owner. Exec, logs and
        remove took any id, so a caller holding the launcher token could
        run commands in any container on the host, the database's
        included. Now none of them reaches a container without our label.
        """
        try:
            container = self.client.containers.get(container_id)
        except Exception as exc:
            raise LauncherError(self.reason(exc)) from exc
        if not config.owns(container.labels):
            raise LauncherError('not a sandbox this service started')
        return container

    @staticmethod
    def _options(name: str, ref: str, role: str, token: str = '', *, keeps_work: bool = False) -> dict:
        """Everything the daemon is told, and where each part came
        from. `name` derives from the request and `token` is passed
        through untouched; the rest is this service's decision."""
        options: dict[str, Any] = {
            'name': name,
            'labels': {**config.labels_for(ref, role), config.ROLE_LABEL: role},
            # The one value the caller supplies, and the agent inside's
            # own: what it answers to, so no other sandbox can drive it.
            'environment': {**config.env_for(role), **({'SIDECAR_TOKEN': token} if token else {})},
            **Containers.limits(role),
        }
        if role == 'app-server':
            # It runs while its app is installed: a crash brings it back,
            # and past a few the reconciler sees it stopped.
            options['restart_policy'] = {'Name': 'on-failure', 'MaximumRetryCount': 5}
        if keeps_work:
            # The sandbox's own volume: removing the container keeps it,
            # so a suspended sandbox resumes on its work. And the server's
            # shared toolchains, which it reads and never writes.
            options['volumes'] = {
                config.volume_for(ref): {'bind': config.WORKSPACE, 'mode': 'rw'},
                config.TOOLCHAINS_VOLUME: {'bind': config.TOOLCHAINS_DIR, 'mode': 'ro'},
            }
        if config.DISK_SIZE:
            options['storage_opt'] = {'size': config.DISK_SIZE}
        return options

    @staticmethod
    def limits(role: str = 'agent') -> dict[str, Any]:
        """What holds anything this service runs: no new privileges, its
        role's share of the node, and its network: an app's backend its own,
        anything else the sandboxes'."""
        small = role == 'app-server'
        cpus = config.APP_SERVER_CPUS if small else config.CPUS
        memory = config.APP_SERVER_MEMORY_MB if small else config.MEMORY_MB
        limits: dict[str, Any] = {
            'security_opt': ['no-new-privileges'],
            'nano_cpus': int(cpus * 1_000_000_000),
            'mem_limit': f'{memory}m',
            # Equal to the memory limit, so none of it is swap: a sandbox
            # that runs out is stopped rather than left thrashing the node.
            'memswap_limit': f'{memory}m',
            'pids_limit': config.APP_SERVER_PIDS_LIMIT if small else config.PIDS_LIMIT,
        }
        network = config.APP_SERVER_NETWORK if small else config.NETWORK
        if network:
            limits['network'] = network
        return limits

    @staticmethod
    def _bounded(argv: list[str]) -> list[str]:
        """`argv` under coreutils' `timeout`, inside the container. The
        daemon's exec has no timeout of its own, and one that hangs holds
        a request thread here for good. Killed outright if it ignores the
        first signal; it exits 124 and the caller reads that as a failure."""
        return ['timeout', '--kill-after=10', str(config.EXEC_TIMEOUT_SECONDS), *argv]

    @staticmethod
    def _streams(output: Any) -> tuple[str, str]:
        if isinstance(output, tuple):
            out, err = output
        else:
            out, err = output, b''
        return (
            (out or b'').decode('utf-8', 'replace'),
            (err or b'').decode('utf-8', 'replace'),
        )

    @staticmethod
    def reason(exc: Exception) -> str:
        return (str(exc).strip() or type(exc).__name__)[:300]

    @property
    def client(self) -> Any:
        if self._client is None:
            import docker

            self._client = docker.from_env()
        return self._client
