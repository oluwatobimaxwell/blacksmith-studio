"""A container's memory limit, as Docker reports it."""
from __future__ import annotations

from typing import Any

__all__ = ['ContainerMemory', 'MIB']

MIB = 1024 * 1024


class ContainerMemory:
    @staticmethod
    def limit_mb(container: Any) -> int:
        return int(((container.attrs or {}).get('HostConfig') or {}).get('Memory') or 0) // MIB
