"""USD COGS computation from token counts + catalog rates.

`ProviderCostCalculator` is the single place that knows how to turn
`(provider, model, tokens)` into dollars-and-cents. The ledger calls
this at write-time so `LLMUsage.provider_cost_usd_micros` is populated
without callers having to thread the catalog through every call site.

The calculator never raises on unknown (provider, model) pairs — it
returns 0 instead. The model id is a string that drifts (vendors
rename, we add new ones, providers in test fixtures use sentinel
ids); a missing rate should not break user-facing chat. Margin-watch
queries that join on (provider, model) will surface zero-cost rows
when something needs catalog attention.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.ai.framework.models.base import AIModel

logger = logging.getLogger(__name__)

_MICROS_PER_USD = 1_000_000


class ProviderCostCalculator:
    def chat_cost_micros(
        self,
        *,
        provider: str,
        model: str,
        input_tokens: int,
        output_tokens: int,
        cached_input_tokens: int = 0,
        cache_creation_input_tokens: int = 0,
    ) -> int:
        ai_model = self._find_chat_model(provider, model)
        if ai_model is None or ai_model.chat is None:
            return 0
        rates = ai_model.chat
        # Anthropic bills cache creation at ~125% of input rate; we
        # treat it as full input rate here (the +25% is a small
        # multiplier on a small slice of typical traffic).
        usd = (
            (input_tokens / 1000.0) * rates.usd_per_kilo_input
            + (output_tokens / 1000.0) * rates.usd_per_kilo_output
            + (cached_input_tokens / 1000.0) * rates.usd_per_kilo_cached_input
            + (cache_creation_input_tokens / 1000.0) * rates.usd_per_kilo_input
        )
        return self._to_micros(usd)

    def voice_cost_micros(
        self,
        *,
        provider: str,
        model: str,
        audio_input_tokens: int = 0,
        audio_output_tokens: int = 0,
        text_input_tokens: int = 0,
        text_output_tokens: int = 0,
        duration_seconds: int = 0,
    ) -> int:
        ai_model = self._find_realtime_model(provider, model)
        if ai_model is None or ai_model.realtime is None:
            return 0
        rates = ai_model.realtime
        has_tokens = (
            audio_input_tokens
            or audio_output_tokens
            or text_input_tokens
            or text_output_tokens
        )
        if has_tokens:
            usd = (
                (audio_input_tokens / 1000.0) * rates.usd_per_kilo_audio_input
                + (audio_output_tokens / 1000.0) * rates.usd_per_kilo_audio_output
                + (text_input_tokens / 1000.0) * rates.usd_per_kilo_text_input
                + (text_output_tokens / 1000.0) * rates.usd_per_kilo_text_output
            )
            return self._to_micros(usd)
        if duration_seconds <= 0:
            return 0
        minutes = duration_seconds / 60.0
        return self._to_micros(minutes * rates.usd_per_minute_fallback)

    @staticmethod
    def _to_micros(usd: float) -> int:
        return max(0, round(usd * _MICROS_PER_USD))

    @staticmethod
    def _find_chat_model(provider: str, model: str) -> 'AIModel | None':
        return _lookup(provider, model)

    @staticmethod
    def _find_realtime_model(provider: str, model: str) -> 'AIModel | None':
        return _lookup(provider, model)


def _lookup(provider: str, model: str) -> 'AIModel | None':
    """Never raises, but never silent either: a lookup that fails
    prices the row at zero, and rows priced at zero were how real
    spend went unrecorded for weeks — the log line is what surfaces
    the catalogue gap before the invoice does."""
    from apps.ai.framework.models.registry import UnknownModel, get_model

    try:
        candidate = get_model(model)
    except UnknownModel:
        logger.warning(
            'cost: no catalogue entry for model %r (provider %r) — '
            'row priced at zero', model, provider,
        )
        return None
    if candidate.vendor != provider:
        logger.warning(
            'cost: model %r belongs to vendor %r, not %r — '
            'row priced at zero', model, candidate.vendor, provider,
        )
        return None
    return candidate
