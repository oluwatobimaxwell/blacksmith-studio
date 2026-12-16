"""`TuningOverride` — what a deploy target sets over a project's Compose files: how many of each service run, their CPU
and memory, the ports they open on the server, how a stack's services update, and how long its services get to be
healthy."""

from __future__ import annotations

import json
from pathlib import Path

__all__ = ['TuningOverride']

#: What it writes into the file laid over the Compose files; the health wait is the deploy's, not Compose's.
WRITTEN = ('replicas', 'resources', 'ports', 'rolling_update')


class TuningOverride:
    """The file is YAML, for its tags: a service run more than once has its `container_name` taken away (`!reset`), as
    one name fits one container, and a service given its ports has the Compose file's replaced (`!override`), not added
    to. The rest is written as JSON values, which YAML reads too."""

    def __init__(self, path: Path, tuning: object) -> None:
        self.path = path
        self._tuning = tuning if isinstance(tuning, dict) else {}

    @property
    def services(self) -> list[str]:
        """The services it names."""
        return [*(self._tuning.get('replicas') or {}), *(self._tuning.get('resources') or {}), *(self._tuning.get('ports') or {})]

    @property
    def wait_seconds(self) -> int:
        """How long its services get to be healthy once started; none for no wait."""
        seconds = self._tuning.get('health_wait_seconds')
        return seconds if isinstance(seconds, int) and seconds > 0 else 0

    @property
    def runs_several(self) -> bool:
        return bool(self._tuning.get('replicas'))

    def files(self, names: list[str]) -> list[Path]:
        """The file to lay over the Compose files, when it sets any of it; one from a deploy before is taken away.
        `names`, the services of the Compose files: a rolling update applies to each of them."""
        if not any(self._tuning.get(key) for key in WRITTEN):
            self.path.unlink(missing_ok=True)
            return []
        update = self._update(self._tuning.get('rolling_update') or {})
        deploy: dict[str, dict] = {name: {'update_config': update} for name in names} if update else {}
        for name, count in (self._tuning.get('replicas') or {}).items():
            deploy.setdefault(name, {})['replicas'] = count
        for name, spec in (self._tuning.get('resources') or {}).items():
            if resources := self._resources(spec):
                deploy.setdefault(name, {})['resources'] = resources
        ports = self._tuning.get('ports') or {}
        lines = ['services:']
        for name in dict.fromkeys([*deploy, *ports]):
            lines.append(f'  {json.dumps(name)}:')
            spec = deploy.get(name)
            if spec and spec.get('replicas', 1) > 1:
                lines.append('    container_name: !reset null')
            if spec:
                lines.append(f'    deploy: {json.dumps(spec)}')
            if name in ports:
                lines.append(self._ports(ports[name]))
        self.path.write_text('\n'.join(lines) + '\n')
        return [self.path]

    @staticmethod
    def published_problem(config: dict) -> str:
        """On one server: a service run more than once that publishes a fixed port, which only one can take."""
        for name, spec in (config.get('services') or {}).items():
            replicas = ((spec or {}).get('deploy') or {}).get('replicas') or 1
            published = [port.get('published') for port in spec.get('ports') or [] if isinstance(port, dict) and port.get('published')]
            if replicas > 1 and published:
                return (
                    f'{name} runs {replicas} times on one server but publishes port {published[0]}, which only one can '
                    'take. Take the port out, as web traffic reaches it through the router, or run one.'
                )
        return ''

    @staticmethod
    def _ports(ports: list[dict]) -> str:
        """In place of the Compose file's: none at all, or each as `server:container`."""
        if not ports:
            return '    ports: !reset []'
        pairs = [f"{each['published']}:{each['target']}" for each in ports]
        return f'    ports: !override {json.dumps(pairs)}'

    @staticmethod
    def _resources(spec: dict) -> dict:
        def of(cpus: str, memory: str) -> dict:
            return {
                **({'cpus': str(spec[cpus])} if cpus in spec else {}),
                **({'memory': f'{spec[memory]}M'} if memory in spec else {}),
            }

        limits, reservations = of('cpus', 'memory_mb'), of('cpus_reserved', 'memory_mb_reserved')
        return {**({'limits': limits} if limits else {}), **({'reservations': reservations} if reservations else {})}

    @staticmethod
    def _update(spec: dict) -> dict:
        return {
            **({'parallelism': spec['parallelism']} if 'parallelism' in spec else {}),
            **({'delay': f"{spec['delay_seconds']}s"} if 'delay_seconds' in spec else {}),
            **({'failure_action': 'rollback' if spec['rollback'] else 'pause'} if 'rollback' in spec else {}),
        }
