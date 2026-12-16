"""What every way of deciding "should this turn reason first?" offers."""

from __future__ import annotations

from typing import TYPE_CHECKING, Protocol

if TYPE_CHECKING:
    from apps.ai.framework.models.usage_scope import UsageScope

__all__ = ['ReasoningDecider']


class ReasoningDecider(Protocol):
    """Given the learner's message, `True` to reason first, `False` to
    answer straight away, `None` when it can't say (the policy then falls
    back to its own rules). Any technology fits behind it: a quick model,
    a local classifier, a fixed rule."""

    def should_reason(self, text: str, *, scope: 'UsageScope | None' = None) -> bool | None: ...
