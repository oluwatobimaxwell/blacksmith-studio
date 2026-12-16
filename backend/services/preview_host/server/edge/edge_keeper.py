"""Keeps the edge joined to every environment's network, in the background."""
from __future__ import annotations

import logging
import threading
from typing import Any

from services.preview_host.server.edge.edge import Edge

logger = logging.getLogger(__name__)

__all__ = ['EdgeKeeper']


class EdgeKeeper:
    INTERVAL_SECONDS = 30

    def __init__(self, client: Any) -> None:
        self._edge = Edge(client)
        self._stopped = threading.Event()

    def start(self) -> None:
        threading.Thread(target=self._loop, daemon=True, name='edge-keeper').start()

    def stop(self) -> None:
        self._stopped.set()

    def _loop(self) -> None:
        while not self._stopped.is_set():
            try:
                self._edge.attach_all()
            except Exception as exc:
                logger.warning('preview host: edge check failed: %s', exc)
            self._stopped.wait(self.INTERVAL_SECONDS)
