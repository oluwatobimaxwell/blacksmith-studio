"""`ComposeOverride` — the file laid over a project's Compose file to route its web service through the router."""

from __future__ import annotations

import json
from pathlib import Path

from services.machine_agent.agent.edge_router import NETWORK, RESOLVER
from services.machine_agent.agent.router_plugin import NAME as PLUGIN

__all__ = ['ComposeOverride']


class ComposeOverride:
    """JSON, which Compose reads as YAML. Each web service joins the router's network as well as its own, and is
    labelled with its address and port; one under review goes through our plugin too, which puts the studio's snip
    script in its pages and lets the studio frame them. Nothing else in the project changes."""

    def __init__(self, path: Path) -> None:
        self.path = path

    def write(self, name: str, routes: list[dict], network: str = NETWORK) -> None:
        """`network` is the router's: the bridge on one node, the overlay across several."""
        self.path.write_text(json.dumps({
            'services': {route['service']: self._routed(f"{name}-{route['service']}", route, network) for route in routes},
            'networks': {network: {'external': True}},
        }, indent=2))

    @classmethod
    def _routed(cls, router: str, web: dict, network: str) -> dict:
        return {
            'networks': ['default', network],
            'labels': {
                **cls._reviewed(router, web.get('review')),
                'traefik.enable': 'true',
                'traefik.docker.network': network,
                f'traefik.http.routers.{router}.rule': f"Host(`{web['host']}`)",
                f'traefik.http.routers.{router}.entrypoints': 'websecure',
                f'traefik.http.routers.{router}.tls.certresolver': RESOLVER,
                f'traefik.http.services.{router}.loadbalancer.server.port': str(web['port']),
            },
        }

    @staticmethod
    def _reviewed(router: str, review: dict | None) -> dict:
        """The labels that send a route through the plugin: the script's address and the studio's origins."""
        if not review:
            return {}
        middleware = f'{router}-review'
        return {
            f'traefik.http.routers.{router}.middlewares': middleware,
            f'traefik.http.middlewares.{middleware}.plugin.{PLUGIN}.script': review['script'],
            f'traefik.http.middlewares.{middleware}.plugin.{PLUGIN}.origins': ','.join(review['origins']),
        }
