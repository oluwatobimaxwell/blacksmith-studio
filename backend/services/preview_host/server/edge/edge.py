"""The edge proxy: how it reaches an environment and what it routes there."""
from __future__ import annotations

import logging
from typing import Any

from services.preview_host.server.config import config
from services.preview_host.server.naming import Labels, Names

logger = logging.getLogger(__name__)

__all__ = ['Edge']


class Edge:
    def __init__(self, client: Any) -> None:
        self._client = client

    def connect(self, network: Any) -> None:
        if not config.edge_container:
            return
        attached = (network.attrs.get('Containers') or {}).values()
        if any(one.get('Name') == config.edge_container for one in attached):
            return
        try:
            network.connect(config.edge_container)
        except Exception as exc:
            if 'already exists' not in str(exc):
                raise

    def attach_all(self) -> int:
        """Join every environment's network. A recreated edge container
        starts on its own network alone and would answer nothing."""
        attached = 0
        for network in self._client.networks.list(filters={'label': f'{Labels.OWNER}={Labels.OWNER_VALUE}'}):
            network.reload()
            try:
                self.connect(network)
                attached += 1
            except Exception as exc:
                logger.warning('preview host: could not attach the edge to %s: %s', network.name, exc)
        return attached

    def disconnect(self, network: Any) -> None:
        if not config.edge_container:
            return
        try:
            network.disconnect(config.edge_container, force=True)
        except Exception:
            pass

    def labels(self, names: Names, *, hostname: str, service: str, port: int, paths: list[str]) -> dict[str, str]:
        router = names.router(service)
        prefix = f'traefik.http.routers.{router}'
        # No `traefik.enable`: our edge takes every app container by its
        # own constraint, and another Traefik on the same daemon (Dokploy's)
        # takes only containers that set it, so it leaves ours alone.
        labels = {
            'traefik.docker.network': names.network,
            f'{prefix}.rule': self.rule(hostname, paths),
            f'{prefix}.entrypoints': config.edge_entrypoint,
            f'{prefix}.service': router,
            f'traefik.http.services.{router}.loadbalancer.server.port': str(port),
        }
        if config.edge_middlewares:
            labels[f'{prefix}.middlewares'] = config.edge_middlewares
        if config.cert_resolver:
            labels.update({
                f'{prefix}.tls': 'true',
                f'{prefix}.tls.certresolver': config.cert_resolver,
                f'{prefix}.tls.domains[0].main': config.domain,
                f'{prefix}.tls.domains[0].sans': f'*.{config.domain}',
            })
        return labels

    @staticmethod
    def rule(hostname: str, paths: list[str]) -> str:
        host = f'Host(`{hostname}`)'
        prefixes = [path for path in paths if path and path != '/']
        if not prefixes:
            return host
        either = ' || '.join(f'PathPrefix(`{path}`)' for path in prefixes)
        return f'{host} && ({either})'
