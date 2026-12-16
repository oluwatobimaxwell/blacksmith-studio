"""`ResolvedVariable` — one variable with references, as its environment's deploy would write it, or why it could not."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['ResolvedVariable']


@dataclass(frozen=True)
class ResolvedVariable:
    key: str
    #: What its deploy writes; empty when it could not be resolved, or is hidden.
    value: str = ''
    #: Why it could not be resolved, in a sentence; empty when it was.
    problem: str = ''
    #: It is a secret, or uses one, so what it resolves to is not shown.
    is_hidden: bool = False
