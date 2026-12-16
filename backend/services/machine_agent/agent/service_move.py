"""`ServiceMove` — services of a swarm moved to another node with their data: stopped, their volumes copied there,
and started there."""

from __future__ import annotations

import logging
import time
from collections.abc import Callable

from services.machine_agent.agent.docker_cli import DockerCli
from services.machine_agent.agent.service_move_failed import ServiceMoveFailed
from services.machine_agent.agent.service_specs import PINNED, ServiceSpecs
from services.machine_agent.agent.volume_copy import VolumeCopy

__all__ = ['ServiceMove']

logger = logging.getLogger('agent')


class ServiceMove:
    """On a manager, through Swarm alone (`VolumeCopy`). A service pinned nowhere has no one node its data is on, so it
    is refused."""

    def __init__(self, run: Callable[[list[str]], str] = DockerCli.run, sleep: Callable[[float], None] = time.sleep) -> None:
        self._run = run
        self._specs = ServiceSpecs(run)
        self._copy = VolumeCopy(run, sleep)

    def pinned_to(self, node_id: str) -> list[str]:
        """The services pinned to a node, of every stack and the registry."""
        return [name for name, spec in self._specs.of(self._specs.names()).items() if ServiceSpecs.pinned(spec) == node_id]

    def move(self, services: list[str], to: str) -> None:
        specs = self._specs.of(services)
        froms = {name: self._from(name, spec) for name, spec in specs.items()}
        moving = [name for name in services if froms[name] != to]
        if not moving:
            return
        replicas = {name: ServiceSpecs.replicas(specs[name]) for name in moving}
        logger.info('Moving %s to node %s.', ', '.join(moving), to)
        self._run(['service', 'scale', '--detach=false', *(f'{name}=0' for name in moving)])
        try:
            for name in moving:
                for volume in ServiceSpecs.volumes(specs[name]):
                    self._copy.across(volume, froms[name], volume, to)
                self._pin(name, froms[name], to)
        except Exception as exc:
            logger.exception('Could not move %s.', ', '.join(moving))
            self._put_back(moving, froms, to)
            raise ServiceMoveFailed(
                f"{self._shown(moving[0])} could not be moved, so it was started again where it was. The runner logs on "
                'the main server say why.',
            ) from exc
        finally:
            self._scale(replicas)

    def _pin(self, name: str, source: str, to: str) -> None:
        self._run(['service', 'update', '--detach=false', '--quiet', '--constraint-rm', f'{PINNED}{source}',
                   '--constraint-add', f'{PINNED}{to}', name])

    def _put_back(self, moving: list[str], froms: dict[str, str], to: str) -> None:
        try:
            specs = self._specs.of(moving)
        except Exception:
            logger.exception('Could not read %s to put it back.', ', '.join(moving))
            return
        for name in moving:
            try:
                if ServiceSpecs.pinned(specs[name]) == to:
                    self._pin(name, to, froms[name])
            except Exception:
                logger.exception('Could not put %s back.', name)

    def _scale(self, replicas: dict[str, int]) -> None:
        if replicas:
            self._run(['service', 'scale', '--detach=false', *(f'{name}={count}' for name, count in replicas.items())])

    def _from(self, name: str, spec: dict) -> str:
        if not (pinned := ServiceSpecs.pinned(spec)):
            raise ServiceMoveFailed(f'{self._shown(name)} may run on any server, so its data is on no one server to move.')
        return pinned

    @staticmethod
    def _shown(name: str) -> str:
        """`db`, of the stack's `shop_db`."""
        return name.split('_', 1)[-1]
