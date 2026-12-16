"""Whether the node has room for another preview's app containers."""
from __future__ import annotations

from typing import Any

from services.preview_host.server.config import config
from services.preview_host.server.naming import Labels
from services.preview_host.server.daemon.container_memory import MIB, ContainerMemory

__all__ = ['NodeMemory']

class NodeMemory:
    """Counts the memory every running preview container is allowed, not
    what it uses now: a container that grows to its limit must still fit.
    An environment's own app containers are left out, since a new release
    replaces them."""

    def __init__(self, client: Any) -> None:
        self._client = client
        self._total_mb: int | None = None

    def fits(self, ref: str, needed_mb: int) -> bool:
        used = self._used_mb(ref)
        # Alone on the node, a release always gets its try: a budget set
        # too low must not hold every deploy back for good.
        return used == 0 or used + needed_mb <= self._budget_mb()

    def _budget_mb(self) -> int:
        if config.memory_budget_mb:
            return config.memory_budget_mb
        if self._total_mb is None:
            self._total_mb = int(self._client.info().get('MemTotal', 0)) // MIB
        return self._total_mb - config.memory_reserved_mb

    def _used_mb(self, ref: str) -> int:
        return sum(
            ContainerMemory.limit_mb(container)
            for container in self._client.containers.list(filters=Labels.owned())
            if not (container.labels.get(Labels.REF) == ref and container.labels.get(Labels.ROLE) == Labels.APP)
        )
