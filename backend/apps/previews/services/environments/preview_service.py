from __future__ import annotations

from dataclasses import dataclass, field

__all__ = ['PreviewService']


@dataclass(frozen=True)
class PreviewService:
    """One service of a preview, as the host reports it, named for people."""

    name: str
    label: str
    kind: str
    role: str
    image: str
    state: str
    health: str
    started_at: str
    restarts: int
    cpus: float
    memory_mb: int
    address: str
    paths: list[str] = field(default_factory=list)
    #: Names only. The values hold secrets.
    env: list[str] = field(default_factory=list)
