"""`RuntimeHealth` — how what an environment serves is running, and why when it is not."""

from __future__ import annotations

from dataclasses import dataclass

from apps.deployments.enums import RuntimeState

__all__ = ['RuntimeHealth']


@dataclass(frozen=True)
class RuntimeHealth:
    state: RuntimeState
    #: One sentence on what is wrong; empty while it runs, or while nothing is served.
    detail: str = ''
