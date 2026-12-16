"""xAI model definitions — Grok Voice (realtime).

xAI prices realtime voice **per minute**, not per token: their published
rate is $0.05/min ($3.00/hr), and `response.done` carries no `usage`
block, so per-token metering has nothing to accrue on. We mirror the
provider's own cost model — `_credits_for_voice` falls back to
`credits_per_minute` when no token data is present, so setting that rate
is the whole billing story. The audio/text token rates stay zero (never
exercised); revisit if xAI ever starts reporting token usage.

Source: https://docs.x.ai/developers/models (realtime voice $0.05/min).
"""

from __future__ import annotations

from utils.pricing import (
    GROK_VOICE_COGS_USD_PER_MINUTE,
    VOICE_CREDITS_PER_MINUTE,
)

from apps.ai.framework.models.base import AIModel, RealtimeProfile

GROK_VOICE = AIModel(
    id='grok-voice-latest',
    display_name='Grok Voice',
    vendor='xai',
    realtime=RealtimeProfile(
        default_voice='eve',
        # Rate + COGS both live in `pricing.py` (single source). At
        # $0.005/credit the 80 cr/min rate is $0.40/min; over the ~$0.04
        # measured COGS that's ~90% margin.
        credits_per_minute=VOICE_CREDITS_PER_MINUTE,
        usd_per_minute_fallback=GROK_VOICE_COGS_USD_PER_MINUTE,
    ),
)

__all__ = ['GROK_VOICE']
