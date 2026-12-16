"""The services an environment's app talks to: Postgres and Redis."""
from __future__ import annotations

from typing import Any

from services.preview_host.server.config import config
from services.preview_host.server.daemon import ContainerMemory, Policy, Resources
from services.preview_host.server.errors import HostError
from services.preview_host.server.naming import Labels, Names

__all__ = ['Addons']


class Addons:
    #: kind → (port, what people call it, what kind of thing it is)
    KINDS = {
        'postgres': (5432, 'PostgreSQL', 'database'),
        'redis': (6379, 'Redis', 'cache'),
    }

    def __init__(self, client: Any) -> None:
        self._client = client
        self._policy = Policy()

    def ensure(self, names: Names, hostname: str, wanted: dict[str, dict]) -> dict[str, dict]:
        """The addons asked for, running at the memory asked for; any
        other is removed. Data lives on volumes, which stay."""
        unknown = set(wanted) - set(self.KINDS)
        if unknown:
            raise HostError(f'unknown addon: {sorted(unknown)[0]}', 400)
        for kind in set(self.KINDS) - set(wanted):
            self._remove(names.addon(kind))
        reached: dict[str, dict] = {}
        for kind, spec in wanted.items():
            name = names.addon(kind)
            if not self._running(name, self._memory_mb(kind, spec or {})):
                self._start(names, hostname, kind, spec or {})
            reached[kind] = {'host': name, 'port': self.KINDS[kind][0]}
        return reached

    def hosts(self, names: Names) -> dict[str, str]:
        """Each running addon's name and its address on the environment's
        network, for an app's hosts file. Under gVisor an app cannot reach
        Docker's name server, so it finds its database by this instead."""
        hosts: dict[str, str] = {}
        for container in self._client.containers.list(filters=Labels.owned(ref=names.ref, role=Labels.ADDON)):
            networks = ((container.attrs or {}).get('NetworkSettings') or {}).get('Networks') or {}
            address = (networks.get(names.network) or {}).get('IPAddress')
            if address:
                hosts[container.name] = address
        return hosts

    @staticmethod
    def _memory_mb(kind: str, spec: dict) -> int:
        return Resources.redis_memory_mb(spec) if kind == 'redis' else config.postgres_memory_mb

    def _remove(self, name: str) -> None:
        try:
            self._client.containers.get(name).remove(force=True)
        except Exception:
            return

    def _running(self, name: str, memory_mb: int) -> bool:
        """Started if it was stopped. One made before addons carried their
        labels, or at another memory, is replaced: its data lives on its
        volume, not in it."""
        try:
            container = self._client.containers.get(name)
        except Exception:
            return False
        if Labels.PORT not in (container.labels or {}) or ContainerMemory.limit_mb(container) != memory_mb:
            container.remove(force=True)
            return False
        if container.status != 'running':
            container.start()
        return True

    def _start(self, names: Names, hostname: str, kind: str, spec: dict) -> None:
        options = self._postgres(names, spec) if kind == 'postgres' else self._redis(Resources.redis_memory_mb(spec))
        image = options.pop('image')
        self._pull(image)
        try:
            self._client.containers.run(
                image,
                name=names.addon(kind),
                network=names.network,
                labels={
                    Labels.OWNER: Labels.OWNER_VALUE,
                    Labels.REF: names.ref,
                    Labels.HOST: hostname,
                    Labels.ROLE: Labels.ADDON,
                    Labels.SERVICE: kind,
                    Labels.PORT: str(self.KINDS[kind][0]),
                    Labels.LABEL: self.KINDS[kind][1],
                    Labels.KIND: self.KINDS[kind][2],
                },
                **options,
            )
        except Exception as exc:
            raise HostError.from_exception(exc) from exc

    def _postgres(self, names: Names, spec: dict) -> dict[str, Any]:
        for key in ('db', 'user', 'password'):
            if not str(spec.get(key) or '').strip():
                raise HostError(f'postgres needs {key}', 400)
        volume = names.volume('postgres')
        self._volume(volume, names.ref)
        return {
            **self._policy.addon(config.postgres_memory_mb),
            'image': config.postgres_image,
            'environment': {
                'POSTGRES_DB': spec['db'],
                'POSTGRES_USER': spec['user'],
                'POSTGRES_PASSWORD': spec['password'],
            },
            'volumes': {volume: {'bind': '/var/lib/postgresql/data', 'mode': 'rw'}},
            'healthcheck': {
                'test': ['CMD-SHELL', f'pg_isready -U {spec["user"]} -d {spec["db"]}'],
                'interval': 3_000_000_000,
                'timeout': 3_000_000_000,
                'retries': 20,
            },
        }

    def _redis(self, memory_mb: int) -> dict[str, Any]:
        memory = max(16, memory_mb - 16)
        return {
            **self._policy.addon(memory_mb),
            'image': config.redis_image,
            'command': [
                'redis-server', '--save', '', '--appendonly', 'no',
                '--maxmemory', f'{memory}mb', '--maxmemory-policy', 'allkeys-lru',
            ],
        }

    def _volume(self, name: str, ref: str) -> None:
        try:
            self._client.volumes.get(name)
        except Exception:
            self._client.volumes.create(
                name=name,
                labels={Labels.OWNER: Labels.OWNER_VALUE, Labels.REF: ref},
            )

    def _pull(self, image: str) -> None:
        try:
            self._client.images.get(image)
        except Exception:
            try:
                self._client.images.pull(image)
            except Exception as exc:
                raise HostError.from_exception(exc) from exc
