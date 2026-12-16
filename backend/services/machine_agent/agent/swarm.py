"""`Swarm` — this server's place in its infrastructure's swarm: made on the first manager, joined by the others."""

from __future__ import annotations

import logging
import socket
import time
from collections.abc import Callable
from typing import Any

from services.machine_agent.agent.swarm_unreachable import SwarmUnreachable

__all__ = ['Swarm']

logger = logging.getLogger('agent')

#: Where managers listen for nodes, and where a node is joined from.
PORT = 2377
#: How long a drained node's tasks get to start elsewhere before it is taken out.
DRAIN_SECONDS = 60


class Swarm:
    """Through the Docker API. `address` is where the other nodes reach this one: a private address when the servers
    share a network, else `find`'s, its public one, looked up the first time a swarm needs it; empty leaves it to
    Docker."""

    def __init__(self, docker: Any, address: str, find: Callable[[], str] = lambda: '') -> None:
        self._docker = docker
        self._given = address
        self._find = find
        self._found: str | None = None

    @property
    def _address(self) -> str:
        if self._given:
            return self._given
        if self._found is None:
            self._found = self._find()
        return self._found

    def state(self) -> dict:
        return self.parse(self._docker.info())

    @staticmethod
    def parse(info: dict) -> dict:
        """`{'node_id', 'state', 'manager'}` of Docker's info: `state` is Docker's, `active` once in a swarm."""
        found = info.get('Swarm') or {}
        return {
            'node_id': found.get('NodeID') or '',
            'state': found.get('LocalNodeState') or '',
            'manager': bool(found.get('ControlAvailable')),
        }

    def ensure(self) -> dict:
        """A swarm with this server as its manager, made the first time: `{'address', 'token', 'node_id'}`, the
        token a worker joins with."""
        if self.state()['state'] != 'active':
            logger.info('Starting a swarm on this server.')
            self._docker.swarm.init(advertise_addr=self._address or None, listen_addr=f'0.0.0.0:{PORT}')
        self._docker.swarm.reload()
        found = self._docker.info().get('Swarm') or {}
        return {
            'address': f"{found.get('NodeAddr') or self._address}:{PORT}",
            'token': self._docker.swarm.attrs['JoinTokens']['Worker'],
            'node_id': found.get('NodeID') or '',
        }

    def join(self, address: str, token: str) -> str:
        """Its node id, joined as a worker; already joined, as it is."""
        if self.state()['state'] != 'active':
            try:
                self._docker.swarm.join(
                    remote_addrs=[address], join_token=token, listen_addr=f'0.0.0.0:{PORT}',
                    advertise_addr=self._address or None,
                )
            except Exception as exc:
                logger.exception('Could not join the swarm at %s.', address)
                raise SwarmUnreachable(self._why(address)) from exc
        return self.state()['node_id']

    def drain(self, node_id: str) -> None:
        """On the manager: its tasks moved to the other nodes, then the node taken out of the swarm."""
        node = self._docker.nodes.get(node_id)
        spec = dict(node.attrs.get('Spec') or {})
        node.update({**spec, 'Role': 'worker', 'Availability': 'drain'})
        deadline = time.monotonic() + DRAIN_SECONDS
        while time.monotonic() < deadline and self._docker.api.tasks(filters={'node': node_id, 'desired-state': 'running'}):
            time.sleep(2)
        node.remove(force=True)

    def roles(self, promote: list[str], demote: list[str]) -> dict[str, str]:
        """On the main manager: those nodes made managers or workers, and every node's role after."""
        for node_id, role in [*((each, 'manager') for each in promote), *((each, 'worker') for each in demote)]:
            node = self._docker.nodes.get(node_id)
            node.update({**dict(node.attrs.get('Spec') or {}), 'Role': role})
        return {node.id: (node.attrs.get('Spec') or {}).get('Role') or '' for node in self._docker.nodes.list()}

    def leave(self) -> None:
        """Out of its swarm, as a server removed from its infrastructure, demoted first. A manager keeps it: what runs
        there stays."""
        state = self.state()
        if state['state'] == 'active' and not state['manager']:
            self._docker.swarm.leave(force=True)

    @staticmethod
    def _why(address: str) -> str:
        host, _, port = address.rpartition(':')
        try:
            with socket.create_connection((host, int(port or PORT)), timeout=5):
                return 'This server reached the manager but could not join its swarm. Its runner logs say why.'
        except (OSError, ValueError):
            return (
                f'This server could not reach the manager at {host} on port {PORT}. Open 2377/tcp, 7946/tcp and udp, '
                '4789/udp and IPsec (ESP) between the servers.'
            )
