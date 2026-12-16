"""OpenAI model definitions — chat completions + Realtime (voice).

`credits_per_minute` is the fallback when a realtime session settles
without token data (lost event, finalize before any `response.done`).

Voice uses `gpt-realtime-mini` (not the full `gpt-realtime`) because
the mini variant runs ~60% cheaper at very similar quality on the
apprentice-coaching workload. The per-token rates here are
calibrated so that one minute of natural conversation (~600 user
audio tokens + 1,200 assistant audio tokens at OpenAI's
tokenization) settles at ~80 credits — about $0.40/min at the
$0.005 topup rate, ~88% gross margin over the ~$0.054/min measured
mini cost. Kept in step with the Grok voice per-minute rate.

Source for the COGS: real per-call measurement (a 2-min 5-sec
call cost $0.28 on the full `gpt-realtime` without caching).
Switching to mini drops that to ~$0.054/min. Billing now meters the
real conversation span (first turn → last turn), so this per-minute
rate reflects actual talk time rather than idle wall-clock.
"""

from __future__ import annotations

from utils.pricing import (
    GPT_4O_CHAT,
    OPENAI_VOICE_COGS_USD_PER_MINUTE,
    OPENAI_VOICE_TOKEN_COGS,
    VOICE_CREDITS_PER_MINUTE,
    openai_voice_token_rates,
)

from apps.ai.framework.models.base import AIModel, ChatProfile, RealtimeProfile

GPT_4O = AIModel(
    id='gpt-4o',
    display_name='GPT-4o',
    vendor='openai',
    chat=ChatProfile(context_window=128_000, supports_vision=True, **GPT_4O_CHAT),
)

GPT_REALTIME = AIModel(
    id='gpt-realtime-mini',
    display_name='GPT Realtime Mini',
    vendor='openai',
    realtime=RealtimeProfile(
        default_voice='alloy',
        # Rate, token rates and COGS all derive from utils.pricing (the
        # single source): the per-minute fallback and the token rates are
        # calibrated to the same VOICE_CREDITS_PER_MINUTE target, so both
        # settlement paths bill the same and a price change is one edit.
        credits_per_minute=VOICE_CREDITS_PER_MINUTE,
        **openai_voice_token_rates(),
        **OPENAI_VOICE_TOKEN_COGS,
        usd_per_minute_fallback=OPENAI_VOICE_COGS_USD_PER_MINUTE,
    ),
)

__all__ = ['GPT_4O', 'GPT_REALTIME']
