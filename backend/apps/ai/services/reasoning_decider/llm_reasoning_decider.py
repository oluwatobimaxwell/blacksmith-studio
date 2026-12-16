"""`ReasoningDecider` backed by the provider's quick model."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from apps.ai.models import LLMUsageKind
from apps.ai.services.reasoning_decider.prompt import QUICK, REASONING_DECIDER_SYSTEM, THINK

if TYPE_CHECKING:
    from apps.ai.framework.models.usage import TokenLedger
    from apps.ai.framework.models.usage_scope import UsageScope

__all__ = ['LLMReasoningDecider']

logger = logging.getLogger(__name__)

#: Past this the check has cost more than it saves; the turn goes on
#: without it.
TIMEOUT_SECONDS = 3.0

#: The answer is one word, but with reasoning off the model still spends
#: some tokens on hidden blocks first: at 4 half the answers came back
#: empty, cut off before the word. It is a ceiling, not a spend: only
#: the tokens actually written are paid for, so the room is free.
MAX_TOKENS = 256


class LLMReasoningDecider:
    """One small call, no reasoning of its own, recorded but never charged:
    the learner pays for the thinking it switches on, not for the asking.
    `None` when it can't say (an error, a timeout, an odd answer), so the
    caller falls back to its own rules."""

    def __init__(self, *, ledger: 'TokenLedger | None' = None) -> None:
        self._ledger = ledger

    def should_reason(self, text: str, *, scope: 'UsageScope | None' = None) -> bool | None:
        from apps.ai.services.agent_router.provider import default_router_model

        try:
            response = (
                default_router_model()
                .provider(ledger=self._ledger)
                .fast_fail(TIMEOUT_SECONDS)
                .generate(
                    system=REASONING_DECIDER_SYSTEM,
                    messages=[{'role': 'user', 'content': text}],
                    tools=[],
                    max_tokens=MAX_TOKENS,
                    usage_scope=scope,
                    usage_kind=LLMUsageKind.REASONING_DECISION,
                    reasoning=False,
                )
            )
        except Exception:  # noqa: BLE001 — the turn goes on with the fallback
            logger.warning('reasoning decider failed; falling back to rules', exc_info=True)
            return None
        answer = ''.join(b.get('text', '') for b in response.content_blocks if b.get('type') == 'text').strip().upper()
        if answer.startswith(THINK):
            return True
        if answer.startswith(QUICK):
            return False
        logger.info('reasoning decider gave no verdict: %r', answer[:40])
        return None
