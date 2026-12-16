"""Anthropic model definitions.

Credit rates anchor at ~$0.01 per credit on Anthropic's $/M pricing
(Sonnet 4.6 = $3 in / $15 out per million tokens). Haiku is the
free router — its parent turn already charged.

USD rates (`usd_per_kilo_*`) populate `LLMUsage.provider_cost_usd_micros`
for margin-watch queries. Anthropic's prompt-caching discount is ~10%
of input rate on cache reads, ~25% premium on cache creation; rates
below reflect that.

`supports_vision` decides whether an attached image or PDF is sent as
a real content block or degraded to a filename reference, so a wrong
value here is a wrong request — keep it accurate per model rather than
conservative. Sonnet 4.6 and Opus 4.7 carry 1M-token context windows;
Haiku 4.5 carries 200K.
"""

from __future__ import annotations

from utils.pricing import HAIKU_CHAT, OPUS_CHAT, SONNET_CHAT

from apps.ai.framework.models.base import AIModel, ChatProfile

CLAUDE_SONNET_46 = AIModel(
    id='claude-sonnet-4-6',
    display_name='Claude Sonnet 4.6',
    vendor='anthropic',
    chat=ChatProfile(
        context_window=1_000_000, supports_vision=True, **SONNET_CHAT,
    ),
)

CLAUDE_OPUS_47 = AIModel(
    id='claude-opus-4-7',
    display_name='Claude Opus 4.7',
    vendor='anthropic',
    chat=ChatProfile(
        context_window=1_000_000, supports_vision=True, **OPUS_CHAT,
    ),
)

CLAUDE_HAIKU_45 = AIModel(
    id='claude-haiku-4-5-20251001',
    display_name='Claude Haiku 4.5',
    vendor='anthropic',
    chat=ChatProfile(
        context_window=200_000, supports_vision=True, **HAIKU_CHAT,
    ),
)

__all__ = ['CLAUDE_HAIKU_45', 'CLAUDE_OPUS_47', 'CLAUDE_SONNET_46']
