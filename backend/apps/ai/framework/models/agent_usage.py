"""`AgentUsage` — one model's share of an agent's work, written down and paid for.

Shared by the two places an agent's tokens are counted: the Claude Code
client, from what the sidecar reports at the end of a run, and the model
gate, from what it saw pass through for a sandbox. It prices by the model
that answered, not by what asked, which is why it lives beside the ledger.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from apps.ai.framework.models.usage_scope import UsageScope

__all__ = ['AgentUsage', 'UNKNOWN_VENDOR']

logger = logging.getLogger(__name__)

#: What a run is attributed to when its model cannot be placed. The
#: vendor is normally read off the model reported, because the cost
#: calculator refuses a row whose provider disagrees with its model —
#: and a row priced at nothing is worse than an honest one.
UNKNOWN_VENDOR = 'claude_code'


class AgentUsage:
    def settle(self, entry: dict[str, Any], scope: 'UsageScope', kind: str) -> None:
        """`entry` is one model's counts, named as the ledger names them."""
        from apps.ai.models import LLMUsageKind
        from apps.ai.framework.models.settlement import UsageSettlement

        model = str(entry.get('model') or '')
        if not model:
            # Real tokens nothing can put a rate against. A broken
            # contract rather than a pricing gap, and distinguished
            # from it because the fixes differ — one wants a catalogue
            # entry, this wants whoever counted to say which model.
            logger.error(
                'agent usage: %s tokens reported with no model — they '
                'cannot be priced',
                int(entry.get('input_tokens') or 0)
                + int(entry.get('output_tokens') or 0),
            )
        UsageSettlement().settle(
            scope=scope,
            kind=kind or LLMUsageKind.AGENT_TURN,
            provider=self.vendor(model),
            model=model,
            input_tokens=int(entry.get('input_tokens') or 0),
            output_tokens=int(entry.get('output_tokens') or 0),
            cached_input_tokens=int(entry.get('cached_input_tokens') or 0),
            cache_creation_input_tokens=int(
                entry.get('cache_creation_input_tokens') or 0,
            ),
        )

    @staticmethod
    def vendor(model: str) -> str:
        """Who actually served the tokens.

        Read off the model rather than hardcoded, because the CLI can be
        pointed at any Anthropic-compatible endpoint. What answered may
        not be Anthropic at all, and the row has to say which vendor's
        rates apply or the cost calculator, which checks the two agree,
        prices it at zero."""
        if not model:
            return UNKNOWN_VENDOR
        try:
            from apps.ai.framework.models.registry import get_model

            return get_model(model).vendor or UNKNOWN_VENDOR
        except Exception:
            logger.warning('agent usage: %r is not a model we can price', model)
            return UNKNOWN_VENDOR
