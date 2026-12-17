"""`AgentConfig` — what the install script hands the agent, read once."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

__all__ = ['AgentConfig']


@dataclass(frozen=True)
class AgentConfig:
    #: The workspace's API, e.g. https://api.example.com.
    url: str
    #: The one-time token from the install command; used once, to join.
    join_token: str
    #: The agent's own volume: its secret is kept here across restarts.
    data: Path
    #: The Docker data directory, mounted read-only, for the disk it sits on.
    docker_root: Path
    #: Where deploys are unpacked: mounted at the same path as on the server, for Compose's bind mounts.
    deploys: Path = Path('/var/lib/blacksmith-experience/deploys')
    #: Where the router listens on the server: 80 and 443, but for a machine where something else holds them.
    http_port: int = 80
    https_port: int = 443
    report_seconds: float = 15
    #: Where the other nodes of its infrastructure reach it: a private address when they share a network. Empty for
    #: its public address.
    node_address: str = ''

    @classmethod
    def from_env(cls) -> 'AgentConfig':
        return cls(
            url=os.environ.get('BLACKSMITH_URL', '').rstrip('/'),
            join_token=os.environ.get('BLACKSMITH_JOIN_TOKEN', ''),
            data=Path(os.environ.get('BLACKSMITH_DATA', '/data')),
            docker_root=Path(os.environ.get('BLACKSMITH_DOCKER_ROOT', '/docker-root')),
            deploys=Path(os.environ.get('BLACKSMITH_DEPLOYS', '/var/lib/blacksmith-experience/deploys')),
            http_port=int(os.environ.get('BLACKSMITH_HTTP_PORT') or 80),
            https_port=int(os.environ.get('BLACKSMITH_HTTPS_PORT') or 443),
            node_address=os.environ.get('BLACKSMITH_NODE_ADDRESS', '').strip(),
        )

    @property
    def socket_url(self) -> str:
        """`wss://…/ws/machines/agent/` from `https://…`, `ws://` from `http://`."""
        return 'ws' + self.url.removeprefix('http') + '/ws/machines/agent/'
