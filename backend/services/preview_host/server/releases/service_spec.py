"""One service of a release, as the backend asked for it, checked."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from services.preview_host.server.errors import HostError
from services.preview_host.server.naming import Names

__all__ = ['ServiceSpec']


@dataclass(frozen=True)
class ServiceSpec:
    name: str
    label: str
    kind: str
    target: str
    port: int
    paths: list[str]
    env: dict[str, str]
    command: list[str]
    health: list[str]

    @classmethod
    def parse(cls, raw: Any) -> 'ServiceSpec':
        if not isinstance(raw, dict):
            raise HostError('bad service', 400)
        name = str(raw.get('name') or '')
        target = str(raw.get('target') or '')
        if not (Names.is_safe(name) and Names.is_safe(target)):
            raise HostError('bad service name or target', 400)
        try:
            port = int(raw.get('port') or 0)
        except (TypeError, ValueError):
            port = 0
        if not 0 < port < 65536:
            raise HostError('bad service port', 400)
        return cls(
            name=name, label=str(raw.get('label') or name), kind=str(raw.get('kind') or 'other'),
            target=target, port=port,
            paths=[str(one) for one in raw.get('paths') or ['/']],
            env={str(key): str(value) for key, value in (raw.get('env') or {}).items()},
            command=[str(one) for one in raw.get('command') or []],
            health=[str(one) for one in raw.get('health') or []],
        )
