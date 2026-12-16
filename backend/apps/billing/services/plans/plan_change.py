from __future__ import annotations

from dataclasses import dataclass, field

__all__ = ['PlanChange']


@dataclass(frozen=True)
class PlanChange:
    slug: str
    #: `create` or `update`.
    action: str
    #: Field name → (was, will be); prices as `currency/interval`.
    fields: dict = field(default_factory=dict)
