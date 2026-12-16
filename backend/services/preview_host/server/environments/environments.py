"""An environment: its network, its addons, its app containers, as a whole."""
from __future__ import annotations

import logging
from concurrent.futures import ThreadPoolExecutor
from typing import Any

from services.preview_host.server.daemon import Quietly
from services.preview_host.server.edge import Edge
from services.preview_host.server.errors import HostError
from services.preview_host.server.naming import Labels, Names
from services.preview_host.server.environments.addons import Addons
from services.preview_host.server.environments.service_report import ServiceReport
from services.preview_host.server.environments.stopped_containers import StoppedContainers

logger = logging.getLogger(__name__)

__all__ = ['Environments']


class Environments:
    #: Docker's stats call takes about a second; read the containers together.
    STATS_WORKERS = 8

    def __init__(self, client: Any) -> None:
        self._client = client
        self._edge = Edge(client)
        self._addons = Addons(client)

    def ensure(self, ref: str, hostname: str, addons: dict[str, dict]) -> dict:
        names = Names(ref)
        network = self._network(names)
        self._edge.connect(network)
        return {'network': names.network, 'addons': self._addons.ensure(names, hostname, addons)}

    def sleep(self, ref: str) -> None:
        containers = self._all(ref)
        apps_first = sorted(containers, key=lambda one: one.labels.get(Labels.ROLE) != Labels.APP)
        for container in apps_first:
            if container.status == 'running':
                container.stop(timeout=10)

    def hold(self, ref: str, held: bool) -> None:
        """Held: asleep, and a visit shows a paused page instead of
        waking it. Released: a visit wakes it again."""
        name = Names(ref).hold()
        try:
            marker = self._client.volumes.get(name)
        except Exception:
            marker = None
        if not held:
            if marker is not None:
                marker.remove(force=True)
            return
        self.sleep(ref)
        if marker is None:
            self._client.volumes.create(name=name, labels={Labels.OWNER: Labels.OWNER_VALUE, Labels.REF: ref})

    def wake(self, ref: str) -> int:
        return StoppedContainers.start(self._all(ref))

    def remove(self, ref: str) -> None:
        names = Names(ref)
        for container in self._all(ref):
            container.remove(force=True, v=True)
        for volume in self._client.volumes.list(filters={'label': f'{Labels.REF}={ref}'}):
            Quietly.run(volume.remove, force=True)
        for image in self._client.images.list(filters={'label': f'{Labels.REF}={ref}'}):
            Quietly.run(self._client.images.remove, image.id, force=True)
        network = self._find_network(names)
        if network is not None:
            self._edge.disconnect(network)
            Quietly.run(network.remove)

    def list(self) -> list[dict]:
        grouped: dict[str, list[Any]] = {}
        for container in self._client.containers.list(all=True, filters=Labels.owned()):
            grouped.setdefault(container.labels.get(Labels.REF, ''), []).append(container)
        running_apps = [
            one for containers in grouped.values() for one in containers
            if one.labels.get(Labels.ROLE) == Labels.APP and one.status == 'running'
        ]
        with ThreadPoolExecutor(max_workers=self.STATS_WORKERS) as pool:
            received = dict(zip((one.id for one in running_apps), pool.map(self._received, running_apps)))
        return [self._describe(ref, containers, received) for ref, containers in grouped.items() if ref]

    def database_sizes(self) -> dict[str, int]:
        """Each environment's Postgres volume, in bytes. Docker measures
        every volume to answer, so this is asked for nightly, not on
        every sync."""
        sizes: dict[str, int] = {}
        for volume in (self._client.df() or {}).get('Volumes') or []:
            ref = (volume.get('Labels') or {}).get(Labels.REF)
            if ref and volume.get('Name') == Names(ref).volume('postgres'):
                sizes[ref] = int(((volume.get('UsageData') or {}).get('Size')) or 0)
        return sizes

    def services(self, ref: str) -> list[dict]:
        """Each service once: during a handover, the newest container of it."""
        report = ServiceReport(self._client)
        order = {Labels.APP: 0, Labels.ADDON: 1}
        described = [report.describe(container) for container in self.newest(ref).values()]
        return sorted(described, key=lambda one: (order.get(one['role'], 2), one['name']))

    def newest(self, ref: str, **wanted: str) -> dict[str, Any]:
        """Each service's newest container, by service name."""
        newest: dict[str, Any] = {}
        for container in self._all(ref, **wanted):
            name = container.labels.get(Labels.SERVICE, container.name)
            created = (container.attrs or {}).get('Created', '')
            if name not in newest or created > (newest[name].attrs or {}).get('Created', ''):
                newest[name] = container
        return newest

    def logs(self, ref: str, service: str, tail: int) -> str:
        for container in self._all(ref, role=Labels.APP):
            if container.labels.get(Labels.SERVICE) == service:
                raw = container.logs(tail=tail, timestamps=True)
                return raw.decode('utf-8', 'replace') if raw else ''
        raise HostError('no such service', 404)

    @staticmethod
    def _describe(ref: str, containers: list[Any], received: dict[str, int]) -> dict:
        apps = [one for one in containers if one.labels.get(Labels.ROLE) == Labels.APP]
        return {
            'ref': ref,
            'hostname': containers[0].labels.get(Labels.HOST, ''),
            'releases': sorted({one.labels.get(Labels.RELEASE, '') for one in apps}),
            'running': bool(apps) and all(one.status == 'running' for one in apps),
            'services': {
                one.labels.get(Labels.SERVICE, one.name): one.status for one in containers
            },
            'received_bytes': sum(received.get(one.id, 0) for one in apps),
        }

    @staticmethod
    def _received(container: Any) -> int:
        try:
            stats = container.stats(stream=False, one_shot=True)
        except Exception:
            return 0
        return sum(int(one.get('rx_bytes') or 0) for one in (stats.get('networks') or {}).values())

    def _network(self, names: Names) -> Any:
        found = self._find_network(names)
        if found is not None:
            return found
        try:
            return self._client.networks.create(
                names.network,
                driver='bridge',
                internal=True,
                labels={Labels.OWNER: Labels.OWNER_VALUE, Labels.REF: names.ref},
            )
        except Exception as exc:
            raise HostError.from_exception(exc) from exc

    def _find_network(self, names: Names) -> Any | None:
        for network in self._client.networks.list(names=[names.network]):
            if network.name == names.network:
                network.reload()
                return network
        return None

    def _all(self, ref: str, **wanted: str) -> list[Any]:
        return self._client.containers.list(all=True, filters=Labels.owned(ref=ref, **wanted))
