from __future__ import annotations

from typing import Any

from services.preview_host.server.naming import Labels

__all__ = ['StoppedContainers']


class StoppedContainers:
    """Waking an environment: its addons first, so the app finds them."""

    @staticmethod
    def start(containers: list[Any]) -> int:
        started = 0
        for container in sorted(containers, key=lambda one: one.labels.get(Labels.ROLE) != Labels.ADDON):
            if container.status != 'running':
                container.start()
                started += 1
        return started
