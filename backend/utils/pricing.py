"""Single source of truth for usage pricing.

The credit dollar price, per-model chat rates, voice rate and flat
per-action credit costs, plus the provider COGS we measure margin
against. The model catalog (`apps.ai...catalog`) and the credit-cost
schedule (`apps.billing.plans`) read from this module. Plan prices are
not here: plans are rows, edited from the admin console.

This lives in `utils` (not `apps.ai` or `apps.billing`) on purpose: both
apps import *down* into it and it imports nothing back, so it can be the
shared pricing config without any import cycle.

Chat/voice model rates and COGS are grouped as dicts keyed to the
`ChatProfile` / `RealtimeProfile` field names, so a catalog entry splats
them in. Per-action prices are plain named constants.
"""

from __future__ import annotations

import math

# ═══════════════════════════════════════════════════════════════════════
# Credit unit price
# ═══════════════════════════════════════════════════════════════════════
# What one purchased credit costs, in USD micro-dollars (1e-6 USD).
# 5_000 micros = $0.005/credit. This anchors topup pricing and every
# margin calculation.
CREDIT_PRICE_USD_MICROS = 5_000

# The most one credit may cost us in provider spend, in USD. The cheapest
# a credit ever sells for is about $0.0038 (the included credits on the
# biggest plans), so this keeps at least 70% of every credit. Every chat
# rate below is held to it by a test.
MAX_PROVIDER_USD_PER_CREDIT = 0.00115


def whole_credits(cost: float) -> int:
    """A fractional credit cost, charged as whole credits rounded up.
    Rounded to a millionth first: float noise like 0.30000000000000004
    must not round up into a credit nobody spent."""
    return max(0, math.ceil(round(cost, 6)))


# ═══════════════════════════════════════════════════════════════════════
# Chat models — retail credits per 1k tokens + provider COGS ($/1k)
# ═══════════════════════════════════════════════════════════════════════
# Keys match `ChatProfile` fields so a catalog entry can `**splat` them.
# `credits_per_kilo_*` is what the user is charged; `usd_per_kilo_*` is
# the provider cost, recorded on `LLMUsage` for margin-watch only.

SONNET_CHAT = dict(
    credits_per_kilo_input=3.0,
    credits_per_kilo_output=15.0,
    # Anthropic bills a cache write at 1.25x input.
    credits_per_kilo_cache_creation_input=3.75,
    usd_per_kilo_input=0.003,
    usd_per_kilo_output=0.015,
    usd_per_kilo_cached_input=0.0003,
)

OPUS_CHAT = dict(
    credits_per_kilo_input=15.0,
    credits_per_kilo_output=75.0,
    credits_per_kilo_cache_creation_input=18.75,
    usd_per_kilo_input=0.015,
    usd_per_kilo_output=0.075,
    usd_per_kilo_cached_input=0.0015,
)

# Free router — its parent turn already charged, so retail is 0.
HAIKU_CHAT = dict(
    credits_per_kilo_input=0.0,
    credits_per_kilo_output=0.0,
    usd_per_kilo_input=0.0008,
    usd_per_kilo_output=0.004,
    usd_per_kilo_cached_input=0.00008,
)

GPT_4O_CHAT = dict(
    credits_per_kilo_input=2.5,
    credits_per_kilo_output=10.0,
    # OpenAI bills a cached read at half of input, not a tenth.
    credits_per_kilo_cached_input=1.25,
    usd_per_kilo_input=0.0025,
    usd_per_kilo_output=0.010,
    usd_per_kilo_cached_input=0.00125,
)

DEEPSEEK_FLASH_CHAT = dict(
    credits_per_kilo_input=0.3,
    credits_per_kilo_output=1.5,
    usd_per_kilo_input=0.00014,
    usd_per_kilo_output=0.00028,
    usd_per_kilo_cached_input=0.000014,
)

DEEPSEEK_PRO_CHAT = dict(
    credits_per_kilo_input=0.5,
    credits_per_kilo_output=2.5,
    usd_per_kilo_input=0.000435,
    usd_per_kilo_output=0.00087,
    usd_per_kilo_cached_input=0.0000435,
)


# ═══════════════════════════════════════════════════════════════════════
# Voice
# ═══════════════════════════════════════════════════════════════════════
# Credits charged per minute of voice, for every provider. Grok bills
# this flat (its API reports no tokens); OpenAI's per-token audio rates
# are calibrated to settle a natural minute at this same figure via
# `openai_voice_token_rates()`.
VOICE_CREDITS_PER_MINUTE = 30

# Provider-side voice COGS ($/min) — margin-watch only, never billed.
GROK_VOICE_COGS_USD_PER_MINUTE = 0.04
OPENAI_VOICE_COGS_USD_PER_MINUTE = 0.054

# OpenAI Realtime published token COGS ($/1k), keyed to RealtimeProfile.
OPENAI_VOICE_TOKEN_COGS = dict(
    usd_per_kilo_audio_input=0.010,
    usd_per_kilo_audio_output=0.020,
    usd_per_kilo_text_input=0.0006,
    usd_per_kilo_text_output=0.0024,
)

# OpenAI token-rate calibration. A natural voice minute tokenizes to
# ~600 input + ~1,200 output audio tokens; price ratios are OpenAI's own
# (output audio ≈ 2× input, text ≈ a tenth of audio). Audio credit rates
# are solved so `0.6·in + 1.2·out == VOICE_CREDITS_PER_MINUTE`.
_MINUTE_AUDIO_INPUT_K = 0.6
_MINUTE_AUDIO_OUTPUT_K = 1.2
_AUDIO_OUTPUT_TO_INPUT = 2.0
_TEXT_TO_AUDIO_INPUT = 0.12
_TEXT_TO_AUDIO_OUTPUT = 0.24


def openai_voice_token_rates(
    credits_per_minute: int = VOICE_CREDITS_PER_MINUTE,
) -> dict[str, float]:
    """Per-1k-token audio + text credit rates for OpenAI Realtime,
    calibrated so a natural minute settles at `credits_per_minute`."""
    audio_in = credits_per_minute / (
        _MINUTE_AUDIO_INPUT_K + _MINUTE_AUDIO_OUTPUT_K * _AUDIO_OUTPUT_TO_INPUT
    )
    audio_out = audio_in * _AUDIO_OUTPUT_TO_INPUT
    return {
        'audio_credits_per_kilo_input': round(audio_in, 3),
        'audio_credits_per_kilo_output': round(audio_out, 3),
        'text_credits_per_kilo_input': round(audio_in * _TEXT_TO_AUDIO_INPUT, 3),
        'text_credits_per_kilo_output': round(audio_out * _TEXT_TO_AUDIO_OUTPUT, 3),
    }


# ═══════════════════════════════════════════════════════════════════════
# Flat per-action credit costs
# ═══════════════════════════════════════════════════════════════════════
# Fixed credits charged for whole actions (as opposed to token-metered
# chat/voice). Consumed by `apps.billing.plans.credit_costs.CREDIT_COSTS`.
CHAT_ROUTINE_CREDITS = 0
CHAT_WITH_TOOLS_CREDITS = 3
PROJECT_PLANNING_CREDITS = 50
SPRINT_PLAN_CREDITS = 30
GROWTH_REVIEW_DOC_CREDITS = 30
SPRINT_RETRO_DOC_CREDITS = 25
DOC_EMBEDDING_PER_10KB_CREDITS = 1
RAG_QUERY_CREDITS = 2


# ═══════════════════════════════════════════════════════════════════════
# Signup welcome grant
# ═══════════════════════════════════════════════════════════════════════
# One-time credits a brand-new workspace's wallet is seeded with in credit
# mode, so the 30-day trial is actually usable (in plan mode the Free
# monthly bundle covers this instead). Sized as a ~3-week taste of the
# product (≈$7.50 of value) — enough for daily chat and a few voice calls
# before a purchase decision, without leaving a large free balance sitting
# as a liability. Kept separate from the Free plan's own monthly
# credits so tuning the trial never touches plan-mode bundle economics.
SIGNUP_WELCOME_CREDITS = 1_500
