"""`EdgeRouter` — the one router on the server: Traefik on ports 80 and 443, serving each deployed web service at its
address with a certificate of its own."""

from __future__ import annotations

import logging
from typing import Any

from docker.errors import NotFound

from services.machine_agent.agent.router_plugin import RouterPlugin

__all__ = ['EdgeRouter']

logger = logging.getLogger('agent')

IMAGE = 'traefik:v3.6'
NAME = 'blacksmith-router'
#: The network the router and every routed web service join.
NETWORK = 'blacksmith-edge'
#: The same across an infrastructure's nodes: an overlay the router joins too, for services deployed as a stack.
MESH = 'blacksmith-mesh'
#: On a router that also reads Swarm's services.
STACKS_LABEL = 'blacksmith.router.stacks'
#: The version of our plugin the router was started with.
PLUGIN_LABEL = 'blacksmith.router.plugin'
#: What `MachineContainers` reads to show it as ours.
PART_LABEL = 'blacksmith.machine.part'
#: The certificate resolver an override names.
RESOLVER = 'letsencrypt'


class EdgeRouter:
    """Started the first time something deploys, and kept after. Certificates come from Let's Encrypt over HTTP on
    port 80, so the server has to be reachable there; they are kept in a volume across restarts."""

    def __init__(self, docker: Any, http_port: int = 80, https_port: int = 443, plugin: RouterPlugin | None = None) -> None:
        self._docker = docker
        self._plugin = plugin or RouterPlugin()
        self._http_port = http_port
        self._https_port = https_port

    def ensure(self, stacks: bool = False) -> None:
        """Running. With `stacks`, on the first manager of several nodes: it also routes to services deployed as a
        stack, across the overlay, and one that did not yet is started again so that it does. One started with another
        version of our plugin is started again with this one."""
        self._network(NETWORK, driver='bridge')
        if stacks:
            self._network(MESH, driver='overlay', attachable=True, options={'encrypted': ''})
        try:
            container = self._docker.containers.get(NAME)
        except NotFound:
            logger.info('Starting the router on ports %s and %s.', self._http_port, self._https_port)
            self._start(stacks)
            return
        labels = container.labels or {}
        stacks = stacks or bool(labels.get(STACKS_LABEL))
        if stacks and not labels.get(STACKS_LABEL) or labels.get(PLUGIN_LABEL) != self._plugin.version():
            logger.info('Starting the router again, to route to stacks too or with its plugin as it is now.')
            # Pulled first, so the sites are down only while the router starts again, not while it downloads.
            self._docker.images.pull(IMAGE)
            container.remove(force=True)
            self._start(stacks, pulled=True)
            return
        if container.status != 'running':
            container.start()

    def _network(self, name: str, **spec: Any) -> None:
        if not self._docker.networks.list(names=[name]):
            self._docker.networks.create(name, **spec)

    def _start(self, stacks: bool, pulled: bool = False) -> None:
        """Made, our plugin unpacked in it, then started: one that fails on the way is taken away, so the next deploy
        starts it afresh rather than starting a router without its plugin."""
        if not pulled:
            self._docker.images.pull(IMAGE)
        container = self._docker.containers.create(
            IMAGE,
            name=NAME,
            restart_policy={'Name': 'unless-stopped'},
            network=NETWORK,
            ports={'80/tcp': self._http_port, '443/tcp': self._https_port},
            labels={PART_LABEL: 'router', PLUGIN_LABEL: self._plugin.version(), **({STACKS_LABEL: 'true'} if stacks else {})},
            volumes={
                '/var/run/docker.sock': {'bind': '/var/run/docker.sock', 'mode': 'ro'},
                'blacksmith-router-certificates': {'bind': '/certificates', 'mode': 'rw'},
            },
            command=[
                '--providers.docker=true',
                '--providers.docker.exposedbydefault=false',
                f'--providers.docker.network={NETWORK}',
                '--entrypoints.web.address=:80',
                '--entrypoints.websecure.address=:443',
                '--entrypoints.web.http.redirections.entrypoint.to=websecure',
                '--entrypoints.web.http.redirections.entrypoint.scheme=https',
                f'--certificatesresolvers.{RESOLVER}.acme.httpchallenge=true',
                f'--certificatesresolvers.{RESOLVER}.acme.httpchallenge.entrypoint=web',
                f'--certificatesresolvers.{RESOLVER}.acme.storage=/certificates/acme.json',
                *self._plugin.flags(),
                *(self._stack_flags() if stacks else []),
            ],
        )
        try:
            if not container.put_archive('/', self._plugin.archive()):
                raise RuntimeError('The router plugin could not be put in the router.')
            if stacks:
                self._docker.networks.get(MESH).connect(NAME)
            container.start()
        except Exception:
            container.remove(force=True)
            raise

    @staticmethod
    def _stack_flags() -> list[str]:
        return ['--providers.swarm=true', '--providers.swarm.exposedbydefault=false', f'--providers.swarm.network={MESH}']
