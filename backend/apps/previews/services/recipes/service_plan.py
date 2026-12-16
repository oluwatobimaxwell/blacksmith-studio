from __future__ import annotations

from dataclasses import dataclass, field

__all__ = ['ServicePlan']


@dataclass(frozen=True)
class ServicePlan:
    """One container of a release: its image target, port, routes and env."""

    name: str
    #: What people call it, and what kind of thing it is.
    label: str
    kind: str
    target: str
    port: int
    paths: tuple[str, ...]
    env: dict[str, str] = field(default_factory=dict)
    command: tuple[str, ...] = ()
    health: tuple[str, ...] = ()

    def as_payload(self) -> dict:
        return {
            'name': self.name, 'label': self.label, 'kind': self.kind, 'target': self.target, 'port': self.port,
            'paths': list(self.paths), 'env': self.env,
            'command': list(self.command), 'health': list(self.health),
        }
