from __future__ import annotations

from dataclasses import dataclass

__all__ = ['ManagedVariable']


@dataclass(frozen=True)
class ManagedVariable:
    """A variable the preview sets itself, as people may see it.

    `value` is None for one that carries a secret, and for any of them
    before the first deploy, when there is nothing to point at yet.
    """

    target: str
    key: str
    value: str | None
    is_secret: bool
