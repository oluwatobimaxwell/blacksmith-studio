"""`ProviderCostCalculator` — USD COGS computation per (provider, model).

These tests pin the load-bearing arithmetic: tokens × catalog rate →
micros. They use the real catalog (no mocking) so a future drift in
the catalog's USD rates is caught here rather than silently rolling
through the margin-watch dashboard.
"""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.ai.framework.models.provider_cost import ProviderCostCalculator


class ChatCostMicros(SimpleTestCase):
    def setUp(self) -> None:
        self.calc = ProviderCostCalculator()

    def test_deepseek_flash_typical_turn(self) -> None:
        # 1,000 input + 500 output on DeepSeek V4 Flash at
        # $0.00014/1K in + $0.00028/1K out = $0.00014 + $0.00014 = $0.00028
        # → 280 micros.
        micros = self.calc.chat_cost_micros(
            provider='deepseek',
            model='deepseek-v4-flash',
            input_tokens=1_000,
            output_tokens=500,
        )
        self.assertEqual(micros, 280)

    def test_cached_input_billed_at_cache_rate(self) -> None:
        # 1,000 cached input on DeepSeek Flash @ $0.000014/1K = $0.000014
        # → 14 micros.
        micros = self.calc.chat_cost_micros(
            provider='deepseek',
            model='deepseek-v4-flash',
            input_tokens=0,
            output_tokens=0,
            cached_input_tokens=1_000,
        )
        self.assertEqual(micros, 14)

    def test_anthropic_sonnet_input_and_output(self) -> None:
        # 2,000 in × $0.003/1K + 1,000 out × $0.015/1K
        # = $0.006 + $0.015 = $0.021 → 21,000 micros.
        micros = self.calc.chat_cost_micros(
            provider='anthropic',
            model='claude-sonnet-4-6',
            input_tokens=2_000,
            output_tokens=1_000,
        )
        self.assertEqual(micros, 21_000)

    def test_anthropic_cache_creation_billed_at_input_rate(self) -> None:
        # 1,000 cache creation tokens on Sonnet billed at full input
        # rate ($0.003/1K) = $0.003 → 3,000 micros.
        micros = self.calc.chat_cost_micros(
            provider='anthropic',
            model='claude-sonnet-4-6',
            input_tokens=0,
            output_tokens=0,
            cache_creation_input_tokens=1_000,
        )
        self.assertEqual(micros, 3_000)

    def test_unknown_model_returns_zero(self) -> None:
        # Drift / typo / new model — return zero rather than raise,
        # so a missing catalog rate doesn't break user-facing chat.
        micros = self.calc.chat_cost_micros(
            provider='openai',
            model='gpt-future-9000',
            input_tokens=1_000,
            output_tokens=1_000,
        )
        self.assertEqual(micros, 0)

    def test_provider_vendor_mismatch_returns_zero(self) -> None:
        # The model id exists but under a different vendor — could be a
        # routing bug or telemetry corruption. Don't attribute COGS to
        # the wrong rate sheet; surface as zero so it's visible.
        micros = self.calc.chat_cost_micros(
            provider='openai',
            model='deepseek-v4-flash',
            input_tokens=1_000,
            output_tokens=1_000,
        )
        self.assertEqual(micros, 0)

    def test_zero_tokens_returns_zero(self) -> None:
        micros = self.calc.chat_cost_micros(
            provider='deepseek',
            model='deepseek-v4-flash',
            input_tokens=0,
            output_tokens=0,
        )
        self.assertEqual(micros, 0)


class VoiceCostMicros(SimpleTestCase):
    def setUp(self) -> None:
        self.calc = ProviderCostCalculator()

    def test_typical_voice_minute_from_tokens(self) -> None:
        # 600 audio in × $0.010/1K + 1,200 audio out × $0.020/1K
        # = $0.006 + $0.024 = $0.030 → 30,000 micros.
        # This is the spec's "typical minute" reference shape (600 user
        # + 1,200 assistant audio tokens). Lower than the $0.054
        # per-minute fallback because real conversations carry overhead
        # (transcription, tool calls, text turns) that the fallback
        # accounts for in a single anchored number.
        micros = self.calc.voice_cost_micros(
            provider='openai',
            model='gpt-realtime-mini',
            audio_input_tokens=600,
            audio_output_tokens=1_200,
        )
        self.assertEqual(micros, 30_000)

    def test_falls_back_to_per_minute_when_token_data_missing(self) -> None:
        # No token data, 120 seconds → 2 minutes × $0.054 = $0.108
        # → 108,000 micros. This is the path that fires when a
        # `response.done` is lost mid-call and we only know duration.
        micros = self.calc.voice_cost_micros(
            provider='openai',
            model='gpt-realtime-mini',
            duration_seconds=120,
        )
        self.assertEqual(micros, 108_000)

    def test_zero_when_no_tokens_and_no_duration(self) -> None:
        micros = self.calc.voice_cost_micros(
            provider='openai',
            model='gpt-realtime-mini',
        )
        self.assertEqual(micros, 0)
