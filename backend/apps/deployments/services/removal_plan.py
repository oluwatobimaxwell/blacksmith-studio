"""`RemovalPlan` — what removing an environment does to the servers it deploys to."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['RemovalPlan']


@dataclass(frozen=True)
class RemovalPlan:
    """What removing it does to the servers it deploys to: the names of those that go with it, or why they stay."""

    servers: tuple[str, ...]
    removes_servers: bool
    #: The other environments, `Project / name`, that deploy to the same servers, so keep them.
    shared_with: tuple[str, ...]
