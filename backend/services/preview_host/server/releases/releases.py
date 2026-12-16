"""Putting a built release in front of traffic, and the last one away.

New containers carry the edge's labels from the start. The edge ignores
a container until Docker calls it healthy, so the old release serves
until the new one can, and keeps serving if it never does.
"""
from __future__ import annotations

import time
from typing import Any

from services.preview_host.server.config import config
from services.preview_host.server.daemon import Policy, Quietly, Resources
from services.preview_host.server.edge import Edge
from services.preview_host.server.environments.addons import Addons
from services.preview_host.server.errors import HostError
from services.preview_host.server.naming import Labels, Names
from services.preview_host.server.releases.health_verdict import HealthVerdict
from services.preview_host.server.releases.service_spec import ServiceSpec

__all__ = ['Releases']


class Releases:
    POLL_SECONDS = 2
    SETTLE_SECONDS = 6
    LOG_TAIL = 80

    def __init__(self, client: Any) -> None:
        self._client = client
        self._edge = Edge(client)
        self._addons = Addons(client)
        self._policy = Policy()

    def roll(
        self, ref: str, release: str, hostname: str, services: list[ServiceSpec],
        resources: Resources | None = None,
    ) -> dict:
        names = Names(ref)
        started: list[Any] = []
        try:
            for spec in services:
                started.append(self._start(names, release, hostname, spec, resources))
            self._wait(started)
        except HostError:
            for container in started:
                Quietly.run(container.remove, force=True)
            raise
        time.sleep(config.handover_seconds)
        retired = self._retire(ref, release)
        self._prune_images(ref)
        return {'containers': [one.name for one in started], 'retired': retired}

    def _start(self, names: Names, release: str, hostname: str, spec: ServiceSpec, resources: Resources | None) -> Any:
        name = names.app(spec.name, release)
        for leftover in self._client.containers.list(all=True, filters={'name': f'^{name}$'}):
            leftover.remove(force=True)
        options: dict[str, Any] = {
            **self._policy.app(resources),
            'name': name,
            'network': names.network,
            'extra_hosts': self._addons.hosts(names),
            'environment': spec.env,
            'labels': {
                Labels.OWNER: Labels.OWNER_VALUE,
                Labels.REF: names.ref,
                Labels.HOST: hostname,
                Labels.RELEASE: release,
                Labels.ROLE: Labels.APP,
                Labels.SERVICE: spec.name,
                Labels.LABEL: spec.label,
                Labels.KIND: spec.kind,
                Labels.PORT: str(spec.port),
                Labels.PATHS: ','.join(spec.paths),
                **self._edge.labels(names, hostname=hostname, service=spec.name, port=spec.port, paths=spec.paths),
            },
        }
        if spec.command:
            options['command'] = spec.command
        if spec.health:
            options['healthcheck'] = {
                'test': spec.health,
                'interval': 2_000_000_000,
                'timeout': 5_000_000_000,
                'retries': 3,
                'start_period': 120_000_000_000,
            }
        try:
            return self._client.containers.run(names.image(release, spec.target), **options)
        except Exception as exc:
            raise HostError.from_exception(exc) from exc

    def _wait(self, containers: list[Any]) -> None:
        deadline = time.monotonic() + config.health_timeout_seconds
        running_since: dict[str, float] = {}
        while True:
            pending = 0
            for container in containers:
                container.reload()
                verdict = self._verdict(container, running_since)
                if verdict == HealthVerdict.FAILED:
                    raise HostError(
                        f'The {container.labels.get(Labels.SERVICE)} service stopped before it was ready.',
                        logs=self._tail(container),
                    )
                if verdict == HealthVerdict.PENDING:
                    pending += 1
            if not pending:
                return
            if time.monotonic() > deadline:
                stuck = next(one for one in containers if self._verdict(one, running_since) == HealthVerdict.PENDING)
                raise HostError(
                    f'The {stuck.labels.get(Labels.SERVICE)} service did not become ready in time.',
                    logs=self._tail(stuck),
                )
            time.sleep(self.POLL_SECONDS)

    def _verdict(self, container: Any, running_since: dict[str, float]) -> str:
        state = container.attrs.get('State') or {}
        if state.get('Status') in ('exited', 'dead') or state.get('Restarting'):
            return HealthVerdict.FAILED
        health = (state.get('Health') or {}).get('Status')
        if health == 'healthy':
            return HealthVerdict.READY
        if health == 'unhealthy':
            return HealthVerdict.FAILED
        if health is None and state.get('Status') == 'running':
            first = running_since.setdefault(container.id, time.monotonic())
            return HealthVerdict.READY if time.monotonic() - first >= self.SETTLE_SECONDS else HealthVerdict.PENDING
        return HealthVerdict.PENDING

    def _retire(self, ref: str, release: str) -> list[str]:
        retired = []
        for container in self._client.containers.list(
            all=True,
            filters=Labels.owned(ref=ref, role=Labels.APP),
        ):
            if container.labels.get(Labels.RELEASE) != release:
                retired.append(container.name)
                Quietly.run(container.stop, timeout=10)
                Quietly.run(container.remove, force=True)
        return retired

    def _prune_images(self, ref: str) -> None:
        images = self._client.images.list(
            filters=Labels.owned(ref=ref, role=Labels.IMAGE),
        )
        releases: dict[str, str] = {}
        for image in images:
            release = image.labels.get(Labels.RELEASE, '')
            created = image.attrs.get('Created', '')
            releases[release] = max(releases.get(release, ''), created)
        keep = set(sorted(releases, key=releases.get, reverse=True)[:config.images_kept])
        for image in images:
            if image.labels.get(Labels.RELEASE, '') not in keep:
                Quietly.run(self._client.images.remove, image.id, force=True)

    def _tail(self, container: Any) -> str:
        try:
            raw = container.logs(tail=self.LOG_TAIL)
        except Exception:
            return ''
        return raw.decode('utf-8', 'replace') if raw else ''
