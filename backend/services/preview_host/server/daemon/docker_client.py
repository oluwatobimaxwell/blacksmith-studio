from __future__ import annotations

from typing import Any

__all__ = ['DockerClient']


class DockerClient:
    """The daemon, connected on first use so the module imports without one."""

    def __init__(self, client: Any = None) -> None:
        self._client = client

    def __getattr__(self, name: str) -> Any:
        if name.startswith('_'):
            raise AttributeError(name)
        if self._client is None:
            import docker

            self._client = docker.from_env(timeout=120)
        return getattr(self._client, name)
