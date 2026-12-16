"""`OwnContainer` — the agent's own container, which it stops or takes away when it is no longer wanted."""

from __future__ import annotations

import socket
from typing import Any

__all__ = ['OwnContainer']


class OwnContainer:
    """Docker names a container's host after its id, so the agent finds itself without being told."""

    def __init__(self, docker: Any) -> None:
        self._docker = docker

    def stop(self) -> None:
        """Stopped, not restarted by its policy, its logs kept for the install script to read."""
        self._docker.containers.get(socket.gethostname()).stop(timeout=1)

    def remove(self) -> None:
        self._docker.containers.get(socket.gethostname()).remove(force=True)
