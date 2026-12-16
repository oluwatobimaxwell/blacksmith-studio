"""What an app container may use: the size a release asked for, held to
the host's maximums. A release that names none gets the host's defaults."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from services.preview_host.server.config import config

__all__ = ['Resources']


@dataclass(frozen=True)
class Resources:
    cpus: float
    memory_mb: int

    @classmethod
    def default(cls) -> 'Resources':
        return cls(cpus=config.app_cpus, memory_mb=config.app_memory_mb)

    @classmethod
    def parse(cls, raw: Any) -> 'Resources':
        raw = raw if isinstance(raw, dict) else {}
        default = cls.default()
        return cls(
            cpus=min(cls._positive(raw.get('cpus'), default.cpus), config.max_app_cpus),
            memory_mb=int(min(cls._positive(raw.get('memory_mb'), default.memory_mb), config.max_app_memory_mb)),
        )

    @staticmethod
    def redis_memory_mb(raw: Any) -> int:
        """The Redis a size asked for, held to the host's maximum."""
        asked = Resources._positive((raw or {}).get('memory_mb') if isinstance(raw, dict) else None, config.redis_memory_mb)
        return int(min(asked, config.max_redis_memory_mb))

    @staticmethod
    def _positive(value: Any, default: float) -> float:
        try:
            number = float(value)
        except (TypeError, ValueError):
            return default
        return number if number > 0 else default
