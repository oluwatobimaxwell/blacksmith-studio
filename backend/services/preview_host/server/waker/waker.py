"""What a visitor to a preview reaches when nothing else answers.

The edge's lowest-priority router sends any preview hostname without a
healthy container here. The only thing this can do is start containers
that already exist and were stopped, so it needs no credential.
"""
from __future__ import annotations

import threading
import time
from typing import Any

from services.preview_host.server.config import config
from services.preview_host.server.daemon import Quietly
from services.preview_host.server.environments import StoppedContainers
from services.preview_host.server.naming import Labels, Names
from services.preview_host.server.waker.wake_page import WakePage

__all__ = ['Waker']


class Waker:
    def __init__(self, client: Any) -> None:
        self._client = client
        self._last: dict[str, float] = {}
        self._lock = threading.Lock()

    def visit(self, hostname: str) -> tuple[int, str]:
        host = hostname.lower().split(':')[0]
        containers = self._containers(host)
        if not containers:
            return 404, WakePage.missing().render(host)
        if self._held(containers):
            return 403, WakePage.paused().render(host)
        if config.wake_enabled and self._may_wake(host):
            Quietly.run(StoppedContainers.start, containers)
        return 503, WakePage.waking().render(host)

    def _containers(self, host: str) -> list[Any]:
        try:
            return self._client.containers.list(all=True, filters=Labels.owned(host=host))
        except Exception:
            return []

    def _held(self, containers: list[Any]) -> bool:
        ref = (containers[0].labels or {}).get(Labels.REF, '')
        if not ref:
            return False
        try:
            self._client.volumes.get(Names(ref).hold())
        except Exception:
            return False
        return True

    def _may_wake(self, host: str) -> bool:
        now = time.monotonic()
        with self._lock:
            if now - self._last.get(host, 0) < config.wake_cooldown_seconds:
                return False
            self._last[host] = now
            return True

