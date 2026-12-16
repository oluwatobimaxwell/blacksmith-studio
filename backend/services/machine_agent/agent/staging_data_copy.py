"""`StagingDataCopy` — a branch's volumes started as a copy of staging's: volume to volume on one server, or node to
node across a swarm. Staging keeps running; the deploy stops the branch's own services first."""

from __future__ import annotations

import logging
from collections.abc import Callable

from services.machine_agent.agent.deploy_failed import DeployFailed
from services.machine_agent.agent.docker_cli import DockerCli
from services.machine_agent.agent.project_labels import COMPOSE_LABEL
from services.machine_agent.agent.service_specs import ServiceSpecs
from services.machine_agent.agent.stack_commands import StackCommands
from services.machine_agent.agent.staging_volumes import StagingVolumes
from services.machine_agent.agent.volume_copy import COPY_SECONDS, IMAGE, VolumeCopy

__all__ = ['StagingDataCopy']

logger = logging.getLogger('agent')

#: Empties `/to` and copies `/from` into it; says `short <needed> <free>` (KiB) instead when it would not fit.
LOCAL_COPY = (
    'need=$(du -sk /from | cut -f1); free=$(df -k /to | awk \'NR==2 {print $4}\'); '
    'if [ "$need" -ge "$free" ]; then echo "short $need $free"; exit 0; fi; '
    'find /to -mindepth 1 -delete && cp -a /from/. /to/'
)
FAILED = "Staging's data could not be copied, so the branch was not started. The runner logs on the server say why."


class StagingDataCopy:
    def __init__(
        self, source: str, config: dict, write: Callable[[str], None], run: Callable[..., str] = DockerCli.run,
        copy: VolumeCopy | None = None,
    ) -> None:
        """From the project `source` (staging's label) into the project Docker Compose reads as `config`; `write` says
        each step in the deploy log."""
        self._source = source
        self._project = str(config.get('name') or '')
        self._volumes, shared = StagingVolumes.of(config, source)
        self._write = write
        self._run = run
        self._copy = copy or VolumeCopy(run)
        if shared:
            write(f"Not copied, as every environment shares them: {', '.join(shared)}.")

    def on_server(self) -> None:
        """Volume to volume through a helper container, each checked to fit on the server's disk first."""
        existing = set(self._attempt(lambda: self._run(['volume', 'ls', '--format', '{{.Name}}'])).split())
        for volume in self._volumes:
            if volume.source not in existing:
                self._write(f'Staging has no {volume.key} volume, so it starts empty.')
                continue
            self._write(f"Copying staging's {volume.key}…")
            self._attempt(lambda: self._run(['volume', 'create', '--label', f'{COMPOSE_LABEL}={self._project}',
                                             '--label', f'com.docker.compose.volume={volume.key}', volume.target]))
            said = self._attempt(lambda: self._run(
                ['run', '--rm', '-v', f'{volume.source}:/from:ro', '-v', f'{volume.target}:/to', IMAGE, 'sh', '-c', LOCAL_COPY],
                seconds=COPY_SECONDS,
            )).strip()
            if said.startswith('short '):
                need, free = (int(each) // 1024 for each in said.split()[1:3])
                raise DeployFailed(
                    f"There is not enough disk on this server for staging's {volume.key}: it needs {need} MB, and "
                    f'{free} MB are free.',
                )

    def across_swarm(self, placements: dict[str, str], main: str) -> None:
        """Node to node: each from the node staging's service using it is pinned to, to the node the branch's is placed
        on (`placements`, else the main)."""
        names = self._attempt(lambda: self._run(StackCommands.services(self._source)[1:])).split()
        staging = self._attempt(lambda: ServiceSpecs(self._run).of(names))
        for volume in self._volumes:
            source_node = next(
                (node for spec in staging.values() if volume.source in ServiceSpecs.volumes(spec) and (node := ServiceSpecs.pinned(spec))), '',
            )
            if not source_node:
                self._write(f'Staging has no {volume.key} volume on one server, so it starts empty.')
                continue
            service = volume.services[0] if volume.services else ''
            self._write(f"Copying staging's {volume.key}…")
            self._attempt(lambda: self._copy.across(volume.source, source_node, volume.target, placements.get(service) or main))

    @staticmethod
    def _attempt(step: Callable[[], object]):
        try:
            return step()
        except DeployFailed:
            raise
        except Exception as exc:
            logger.exception('Copying staging data failed.')
            raise DeployFailed(FAILED) from exc
