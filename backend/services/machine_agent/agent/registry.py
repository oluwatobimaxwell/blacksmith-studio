"""`Registry` — where a deploy across nodes keeps the images it builds, so each node pulls the ones it runs."""

from __future__ import annotations

import base64
import hashlib
import logging
import secrets
from pathlib import Path
from typing import Any

from docker.types import EndpointSpec, Mount

from services.machine_agent.agent.edge_router import MESH, PART_LABEL, RESOLVER
from services.machine_agent.agent.private_text import PrivateText

__all__ = ['Registry']

logger = logging.getLogger('agent')

IMAGE = 'registry:2'
NAME = 'blacksmith-registry'
USER = 'blacksmith'


class Registry:
    """A Swarm service on the first manager, its images in a volume there. Nothing publishes its port: it is reached
    only through the router, at its own address over HTTPS, with a password this runner made and keeps beside its
    secret. Swarm hands the nodes the login with each deploy."""

    def __init__(self, docker: Any, data: Path) -> None:
        self._docker = docker
        self._password_file = data / 'registry-password'

    @property
    def password(self) -> str:
        if not self._password_file.exists():
            self._password_file.parent.mkdir(parents=True, exist_ok=True)
            PrivateText.write(self._password_file, secrets.token_urlsafe(32))
        return self._password_file.read_text().strip()

    def ensure(self, host: str, node_id: str) -> None:
        """Running at `host`, pinned to `node_id`, the main manager, with this runner's password. One at another
        address, or kept by the main manager before this one, is made again over the same volume."""
        found = self._docker.services.list(filters={'name': NAME})
        service = next((each for each in found if each.name == NAME), None)
        routed = self._routed(host)
        labels = (service.attrs.get('Spec') or {}).get('Labels') or {} if service is not None else {}
        if service is not None and all(labels.get(key) == value for key, value in routed.items()):
            return
        if service is not None:
            service.remove()
        logger.info('Starting the image registry at %s.', host)
        self._docker.services.create(
            IMAGE,
            name=NAME,
            networks=[MESH],
            constraints=[f'node.id == {node_id}'],
            mounts=[Mount(target='/var/lib/registry', source=NAME, type='volume')],
            endpoint_spec=EndpointSpec(ports={}),
            labels={**routed, PART_LABEL: 'registry'},
        )

    def _routed(self, host: str) -> dict[str, str]:
        digest = base64.b64encode(hashlib.sha1(self.password.encode()).digest()).decode()
        return {
            'traefik.enable': 'true',
            'traefik.swarm.network': MESH,
            f'traefik.http.routers.{NAME}.rule': f'Host(`{host}`)',
            f'traefik.http.routers.{NAME}.entrypoints': 'websecure',
            f'traefik.http.routers.{NAME}.tls.certresolver': RESOLVER,
            f'traefik.http.routers.{NAME}.middlewares': f'{NAME}-auth',
            f'traefik.http.middlewares.{NAME}-auth.basicauth.users': f'{USER}:{{SHA}}{digest}',
            f'traefik.http.services.{NAME}.loadbalancer.server.port': '5000',
        }
