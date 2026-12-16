"""Which `ReasoningDecider` runs, by the `REASONING_DECIDER` setting.

Adding another technology is a class with `should_reason` and one entry
here; the chat runner never changes."""

from __future__ import annotations

from typing import TYPE_CHECKING, Callable

from django.conf import settings

from apps.ai.services.reasoning_decider.llm_reasoning_decider import LLMReasoningDecider
from apps.ai.services.reasoning_decider.reasoning_decider import ReasoningDecider
from apps.ai.services.reasoning_decider.rules_only_decider import RulesOnlyDecider

if TYPE_CHECKING:
    from apps.ai.framework.models.usage import TokenLedger

__all__ = ['DECIDERS', 'reasoning_decider']


DECIDERS: dict[str, Callable[['TokenLedger | None'], ReasoningDecider]] = {
    'llm': lambda ledger: LLMReasoningDecider(ledger=ledger),
    'off': lambda ledger: RulesOnlyDecider(),
}


def reasoning_decider(*, ledger: 'TokenLedger | None' = None) -> ReasoningDecider:
    """The configured decider; an unknown name falls back to `llm` rather
    than failing every chat turn over a typo."""
    build = DECIDERS.get(settings.REASONING_DECIDER, DECIDERS['llm'])
    return build(ledger)
