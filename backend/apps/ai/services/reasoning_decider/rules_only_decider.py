"""`REASONING_DECIDER=off`: no check of its own, the policy's rules decide."""

from __future__ import annotations

__all__ = ['RulesOnlyDecider']


class RulesOnlyDecider:
    def should_reason(self, text, *, scope=None) -> bool | None:
        return None
