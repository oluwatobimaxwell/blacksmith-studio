"""Model-aware metering. Wallet semantics live in
`apps.billing.__tests__.tests_ai_credit_meter_service`; here we cover
precheck / charge / spillover behaviour layered onto each method."""

from __future__ import annotations

import math

from django.test import TestCase, override_settings

from apps.billing.__tests__.factories import (
    make_user,
    topup_wallet,
    upgrade_subject_to_plan,
)
from apps.billing.enums import PeriodKind, UsageMetric
from apps.billing.exceptions import QuotaExceeded
from apps.billing.models import CreditWallet
from apps.billing.services import BillingSubjectService
from apps.billing.services.plans.plan_service import PlanService
from apps.billing.services.usage.usage_repo import UsageRepo

from apps.ai.framework.models import (
    CLAUDE_HAIKU_45,
    CLAUDE_OPUS_47,
    CLAUDE_SONNET_46,
    DEEPSEEK_FLASH,
    DEEPSEEK_V4_PRO,
    GPT_4O,
    GPT_REALTIME,
    AIModel,
    ChatProfile,
    ChatUsage,
    ModelDoesNotSupport,
    VoiceUsage,
)
from utils.pricing import (
    VOICE_CREDITS_PER_MINUTE,
    openai_voice_token_rates,
)
from apps.ai.framework.models.providers.base import LLMProvider, ProviderResponse
from apps.ai.framework.models.providers.deepseek import DeepSeekProvider
from apps.ai.framework.models.providers.deepseek_files import DeepSeekFileStore


def _drain_included(subject) -> None:
    plan = PlanService().get_plan_for(subject)
    UsageRepo().increment(
        subject, UsageMetric.AI_CREDITS, plan.monthly_credits,
        period_kind=PeriodKind.MONTH,
    )


# Rates picked so the default stub (10 in / 4 out) costs exactly 10
# credits: ceil(10/1000 * 1000 + 4/1000 * 0) = 10.
_HEAVY = AIModel(
    id='test-heavy', display_name='Test Heavy', vendor='anthropic',
    chat=ChatProfile(
        context_window=1,
        credits_per_kilo_input=1000.0,
        credits_per_kilo_output=0.0,
    ),
)
_HEAVY_STUB_COST = 10


# Rates that make each stub call cost a FRACTION of a credit, so per-call
# rounding (what the usage ledger records per row) diverges from rounding
# the turn's summed tokens once.
_FRACTIONAL = AIModel(
    id='test-fractional', display_name='Test Fractional', vendor='anthropic',
    chat=ChatProfile(
        context_window=1,
        credits_per_kilo_input=50.0,   # 10 in tokens → 0.5 cr → ceil 1/call
        credits_per_kilo_output=0.0,
    ),
)


class _StubProvider(LLMProvider):
    vendor = 'stub'

    def __init__(self, response: ProviderResponse | None = None) -> None:
        self._model = 'stub'
        self._response = response or ProviderResponse(
            content_blocks=[{'type': 'text', 'text': 'ok'}],
            stop_reason='end_turn',
            input_tokens=10,
            output_tokens=4,
        )
        self.calls = 0

    def generate(self, **_kwargs) -> ProviderResponse:
        self.calls += 1
        return self._response


@override_settings(BILLING_ENABLED=True)
class MeteredTurnTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='turn@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        upgrade_subject_to_plan(self.subject, 'max')

    def test_charges_token_cost_on_normal_exit(self) -> None:
        _drain_included(self.subject)
        topup_wallet(self.subject, 50)
        stub = _StubProvider()
        with _HEAVY.metered_turn(user=self.user, provider=stub) as provider:
            provider.generate()
        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        self.assertEqual(wallet.purchased_balance, 50 - _HEAVY_STUB_COST)

    def test_aggregates_tokens_across_tool_loop(self) -> None:
        # Three internal generates should fold into one charge.
        _drain_included(self.subject)
        topup_wallet(self.subject, 50)
        stub = _StubProvider()
        with _HEAVY.metered_turn(user=self.user, provider=stub) as provider:
            provider.generate()
            provider.generate()
            provider.generate()
        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        # 3 × 10 in tokens → ceil(30/1000 * 1000) = 30
        self.assertEqual(wallet.purchased_balance, 50 - 30)

    def test_charges_sum_of_per_call_credits_to_match_usage_ledger(self) -> None:
        # Each call costs 0.5 credits → ceil 1 per call, which is exactly
        # what the usage ledger writes per row. Three calls must bill 3
        # (the sum of per-call ceils), NOT ceil(3 × 0.5) = 2 — so the
        # wallet statement reconciles with the usage page row-for-row.
        _drain_included(self.subject)
        topup_wallet(self.subject, 50)
        stub = _StubProvider()
        with _FRACTIONAL.metered_turn(user=self.user, provider=stub) as provider:
            provider.generate()
            provider.generate()
            provider.generate()
        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        self.assertEqual(wallet.purchased_balance, 50 - 3)

    def test_does_not_charge_when_block_raises_before_any_generate(self) -> None:
        # No `generate()` ran → zero tokens consumed → nothing to bill.
        _drain_included(self.subject)
        topup_wallet(self.subject, 50)
        with self.assertRaises(RuntimeError):
            with _HEAVY.metered_turn(user=self.user, provider=_StubProvider()):
                raise RuntimeError('boom')
        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        self.assertEqual(wallet.purchased_balance, 50)

    def test_charges_consumed_tokens_when_block_raises_after_generate(self) -> None:
        # The provider call already cost money; a turn that fails after
        # generating must still remit credits for the tokens it burned.
        _drain_included(self.subject)
        topup_wallet(self.subject, 50)
        with self.assertRaises(RuntimeError):
            with _HEAVY.metered_turn(
                user=self.user, provider=_StubProvider(),
            ) as provider:
                provider.generate()
                raise RuntimeError('boom after a real provider call')
        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        # 1 × 10 in tokens → ceil(10/1000 * 1000) = 10 charged.
        self.assertEqual(wallet.purchased_balance, 50 - 10)

    def test_should_hand_out_the_wrapped_providers_own_file_store(self) -> None:
        # A file id uploaded to another vendor's store fails every later turn of the chat.
        deepseek = DeepSeekProvider.__new__(DeepSeekProvider)

        with _HEAVY.metered_turn(user=None, provider=deepseek) as provider:
            store = provider.file_store()

        self.assertIsInstance(store, DeepSeekFileStore)

    def test_precheck_raises_when_balance_is_zero(self) -> None:
        _drain_included(self.subject)
        entered = False
        with self.assertRaises(QuotaExceeded):
            with _HEAVY.metered_turn(user=self.user, provider=_StubProvider()):
                entered = True
        self.assertFalse(entered, 'block ran despite precheck failure')

    def test_precheck_passes_with_any_positive_balance(self) -> None:
        # A long turn that overruns drains wallet to 0; the next turn
        # is what gets cut off.
        _drain_included(self.subject)
        topup_wallet(self.subject, 1)
        with _HEAVY.metered_turn(
            user=self.user, provider=_StubProvider(),
        ) as provider:
            provider.generate()
        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        self.assertEqual(wallet.purchased_balance, 0)

    def test_user_none_is_passthrough(self) -> None:
        stub = _StubProvider()
        topup_wallet(self.subject, 5)
        with _HEAVY.metered_turn(provider=stub) as provider:
            provider.generate()
        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        self.assertEqual(wallet.purchased_balance, 5)

    def test_router_class_model_skips_precheck_and_charge(self) -> None:
        # Haiku has both rates at 0 — gate is skipped, nothing charged.
        _drain_included(self.subject)
        with CLAUDE_HAIKU_45.metered_turn(
            user=self.user, provider=_StubProvider(),
        ) as provider:
            provider.generate()
        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        self.assertEqual(wallet.purchased_balance, 0)

    def test_on_chat_only_model_voice_method_raises(self) -> None:
        with self.assertRaises(ModelDoesNotSupport):
            CLAUDE_SONNET_46.settle_voice(
                self.user, VoiceUsage(duration_seconds=30),
            )


@override_settings(BILLING_ENABLED=True)
class GenerateSingleShotTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='single@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        upgrade_subject_to_plan(self.subject, 'max')

    def test_try_generate_returns_none_when_balance_is_zero(self) -> None:
        _drain_included(self.subject)
        from unittest import mock

        with mock.patch.object(AIModel, 'provider', return_value=_StubProvider()):
            result = CLAUDE_SONNET_46.try_generate(
                user=self.user,
                system='', messages=[], tools=[],
            )
        self.assertIsNone(result)

    def test_try_generate_returns_response_when_credits_available(self) -> None:
        topup_wallet(self.subject, 5)
        from unittest import mock

        with mock.patch.object(AIModel, 'provider', return_value=_StubProvider()):
            result = CLAUDE_SONNET_46.try_generate(
                user=self.user,
                system='', messages=[], tools=[],
            )
        self.assertIsNotNone(result)


@override_settings(BILLING_ENABLED=True)
class VoiceMeterTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='voice@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        upgrade_subject_to_plan(self.subject, 'max')

    def test_settle_charges_minutes_rounded_up(self) -> None:
        _drain_included(self.subject)
        topup_wallet(self.subject, 500)
        GPT_REALTIME.settle_voice(
            self.user, VoiceUsage(duration_seconds=90),
        )
        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        self.assertEqual(
            wallet.purchased_balance,
            500 - 2 * GPT_REALTIME.realtime.credits_per_minute,
        )

    def test_settle_under_one_minute_still_charges_one_minute(self) -> None:
        _drain_included(self.subject)
        topup_wallet(self.subject, 100)
        GPT_REALTIME.settle_voice(
            self.user, VoiceUsage(duration_seconds=5),
        )
        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        self.assertEqual(
            wallet.purchased_balance,
            100 - GPT_REALTIME.realtime.credits_per_minute,
        )

    def test_settle_zero_duration_is_noop(self) -> None:
        topup_wallet(self.subject, 100)
        GPT_REALTIME.settle_voice(
            self.user, VoiceUsage(duration_seconds=0),
        )
        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        self.assertEqual(wallet.purchased_balance, 100)

    def test_settle_overrun_drains_wallet_to_zero(self) -> None:
        _drain_included(self.subject)
        topup_wallet(self.subject, GPT_REALTIME.realtime.credits_per_minute)
        GPT_REALTIME.settle_voice(
            self.user, VoiceUsage(duration_seconds=300),
        )
        wallet = CreditWallet.objects.get(organization=self.subject.organization)
        self.assertEqual(wallet.purchased_balance, 0)

    def test_chat_only_model_settle_raises_capability(self) -> None:
        with self.assertRaises(ModelDoesNotSupport):
            CLAUDE_SONNET_46.settle_voice(
                self.user, VoiceUsage(duration_seconds=60),
            )

    def test_settle_writes_llm_usage_row_with_voice_cost(self) -> None:
        from apps.ai.models import LLMUsage, LLMUsageKind
        from apps.ai.framework.models.usage_scope import UsageScope

        _drain_included(self.subject)
        topup_wallet(self.subject, 500)
        GPT_REALTIME.settle_voice(
            self.user,
            VoiceUsage(
                duration_seconds=60,
                audio_input_tokens=600,
                audio_output_tokens=1_200,
            ),
            scope=UsageScope(user=self.user),
        )
        row = LLMUsage.objects.get(
            user=self.user, kind=LLMUsageKind.VOICE_SETTLEMENT,
        )
        # 600 × $0.010/1K + 1200 × $0.020/1K = $0.030 → 30,000 micros.
        self.assertEqual(row.provider_cost_usd_micros, 30_000)
        self.assertEqual(row.provider, 'openai')
        self.assertEqual(row.model, 'gpt-realtime-mini')

    def test_settle_writes_row_even_when_charge_is_zero(self) -> None:
        # Even a zero-duration settle should be observable as a
        # `VOICE_SETTLEMENT` row — useful for end-of-call audit trails.
        from apps.ai.models import LLMUsage, LLMUsageKind

        GPT_REALTIME.settle_voice(
            self.user, VoiceUsage(duration_seconds=0),
        )
        self.assertTrue(
            LLMUsage.objects.filter(
                user=self.user, kind=LLMUsageKind.VOICE_SETTLEMENT,
            ).exists(),
        )


class CapabilityGuardTests(TestCase):
    def test_generate_on_realtime_only_model_raises(self) -> None:
        with self.assertRaises(ModelDoesNotSupport):
            GPT_REALTIME.generate(system='', messages=[], tools=[])

    def test_metered_turn_on_realtime_only_model_raises(self) -> None:
        with self.assertRaises(ModelDoesNotSupport):
            with GPT_REALTIME.metered_turn():
                pass

    def test_mint_session_on_chat_only_model_raises(self) -> None:
        with self.assertRaises(ModelDoesNotSupport):
            CLAUDE_SONNET_46.mint_session(agent=None)


class CatalogRatesTests(TestCase):
    """Pin per-model rates. Changing these is a pricing decision and
    should fail this test so reviewers notice."""

    def test_sonnet_default_rates(self) -> None:
        self.assertEqual(CLAUDE_SONNET_46.chat.credits_per_kilo_input, 3.0)
        self.assertEqual(CLAUDE_SONNET_46.chat.credits_per_kilo_output, 15.0)

    def test_opus_is_five_times_sonnet(self) -> None:
        self.assertEqual(CLAUDE_OPUS_47.chat.credits_per_kilo_input, 15.0)
        self.assertEqual(CLAUDE_OPUS_47.chat.credits_per_kilo_output, 75.0)

    def test_haiku_router_is_free(self) -> None:
        self.assertEqual(CLAUDE_HAIKU_45.chat.credits_per_kilo_input, 0.0)
        self.assertEqual(CLAUDE_HAIKU_45.chat.credits_per_kilo_output, 0.0)

    def test_gpt_4o_default_rates(self) -> None:
        self.assertEqual(GPT_4O.chat.credits_per_kilo_input, 2.5)
        self.assertEqual(GPT_4O.chat.credits_per_kilo_output, 10.0)

    def test_voice_model_per_minute_rate(self) -> None:
        # Wired to the single source, not a literal — a price change in
        # pricing.py flows here without a test edit.
        self.assertEqual(
            GPT_REALTIME.realtime.credits_per_minute, VOICE_CREDITS_PER_MINUTE,
        )

    def test_deepseek_v4_flash_matches_sonnet_rates(self) -> None:
        # User-facing cost-per-turn stays consistent across models;
        # the margin lives behind the scenes.
        self.assertEqual(DEEPSEEK_FLASH.chat.credits_per_kilo_input, 0.3)
        self.assertEqual(DEEPSEEK_FLASH.chat.credits_per_kilo_output, 1.5)
        self.assertEqual(DEEPSEEK_FLASH.vendor, 'deepseek')
        self.assertEqual(DEEPSEEK_FLASH.id, 'deepseek-flash')

    def test_deepseek_v4_pro_carries_premium_rate(self) -> None:
        self.assertEqual(DEEPSEEK_V4_PRO.chat.credits_per_kilo_input, 0.5)
        self.assertEqual(DEEPSEEK_V4_PRO.chat.credits_per_kilo_output, 2.5)
        self.assertEqual(DEEPSEEK_V4_PRO.vendor, 'deepseek')
        self.assertEqual(DEEPSEEK_V4_PRO.id, 'deepseek-v4-pro')

    def test_voice_model_token_rates(self) -> None:
        # The catalog's audio/text rates are exactly what the single-
        # source calibration helper produces — no hand-maintained copy.
        rt = GPT_REALTIME.realtime
        expected = openai_voice_token_rates()
        self.assertEqual(
            rt.audio_credits_per_kilo_input,
            expected['audio_credits_per_kilo_input'],
        )
        self.assertEqual(
            rt.audio_credits_per_kilo_output,
            expected['audio_credits_per_kilo_output'],
        )
        self.assertEqual(
            rt.text_credits_per_kilo_input,
            expected['text_credits_per_kilo_input'],
        )
        self.assertEqual(
            rt.text_credits_per_kilo_output,
            expected['text_credits_per_kilo_output'],
        )

    def test_voice_model_uses_mini_variant(self) -> None:
        # Full `gpt-realtime` is ~60% more expensive at similar
        # quality. Pin the cheaper variant in the catalog so anyone
        # who changes the default model upward fails this test
        # before the deploy.
        self.assertEqual(GPT_REALTIME.id, 'gpt-realtime-mini')


@override_settings(BILLING_ENABLED=True)
class TokenFormulaTests(TestCase):
    """Direct coverage of `_credits_for_chat` — the formula the catalog
    feeds into. Independent of metering plumbing."""

    def test_sonnet_typical_turn_costs_six_credits(self) -> None:
        # 500 in / 300 out → 3 * 0.5 + 15 * 0.3 = 1.5 + 4.5 = 6
        cost = CLAUDE_SONNET_46._credits_for_chat(
            ChatUsage(input_tokens=500, output_tokens=300),
        )
        self.assertEqual(cost, 6)

    def test_opus_typical_turn_costs_thirty_credits(self) -> None:
        cost = CLAUDE_OPUS_47._credits_for_chat(
            ChatUsage(input_tokens=500, output_tokens=300),
        )
        # 15 * 0.5 + 75 * 0.3 = 7.5 + 22.5 = 30
        self.assertEqual(cost, 30)

    def test_haiku_always_zero(self) -> None:
        cost = CLAUDE_HAIKU_45._credits_for_chat(
            ChatUsage(input_tokens=10_000, output_tokens=10_000),
        )
        self.assertEqual(cost, 0)

    def test_empty_usage_is_zero(self) -> None:
        cost = CLAUDE_SONNET_46._credits_for_chat(ChatUsage())
        self.assertEqual(cost, 0)

    def test_long_turn_scales_with_tokens(self) -> None:
        # 10k in / 10k out → 3 * 10 + 15 * 10 = 30 + 150 = 180
        cost = CLAUDE_SONNET_46._credits_for_chat(
            ChatUsage(input_tokens=10_000, output_tokens=10_000),
        )
        self.assertEqual(cost, 180)

    def test_cache_reads_bill_at_a_tenth_of_the_input_rate(self) -> None:
        """Cache tokens used to earn no credits at all — on agentic
        runs they are most of the input, so the dominant token class
        went out free while it cost real dollars."""
        # 100k cached → 3 * 0.1 * 100 = 30, exactly: float noise in
        # 0.1 * 3 must not round up into a 31st credit.
        cost = CLAUDE_SONNET_46._credits_for_chat(
            ChatUsage(cached_input_tokens=100_000),
        )
        self.assertEqual(cost, 30)

    def test_cache_creation_bills_at_the_input_rate_unless_set(self) -> None:
        from apps.ai.framework.models.base import AIModel, ChatProfile

        model = AIModel(
            id='x', display_name='x', vendor='x',
            chat=ChatProfile(context_window=1000, credits_per_kilo_input=1.0),
        )

        cost = model._credits_for_chat(
            ChatUsage(cache_creation_input_tokens=10_000),
        )
        self.assertEqual(cost, 10)

    def test_sonnet_cache_writes_bill_at_a_quarter_over_input(self) -> None:
        # 10k created → 3.75 * 10 = 37.5 → 38
        cost = CLAUDE_SONNET_46._credits_for_chat(
            ChatUsage(cache_creation_input_tokens=10_000),
        )
        self.assertEqual(cost, 38)

    def test_an_explicit_cache_rate_beats_the_derived_one(self) -> None:
        from apps.ai.framework.models.base import AIModel, ChatProfile

        model = AIModel(
            id='x', display_name='x', vendor='x',
            chat=ChatProfile(
                context_window=1000,
                credits_per_kilo_input=1.0,
                credits_per_kilo_cached_input=0.5,
            ),
        )

        cost = model._credits_for_chat(
            ChatUsage(cached_input_tokens=10_000),
        )
        self.assertEqual(cost, 5)


@override_settings(BILLING_ENABLED=True)
class VoiceTokenFormulaTests(TestCase):
    """Voice pricing — token-based when usage carries splits, minute
    fallback otherwise."""

    def test_realistic_minute_settles_at_the_per_minute_rate(self) -> None:
        # OpenAI Realtime tokenizes ~600 user audio + ~1,200 assistant
        # audio tokens per minute of natural conversation. The token
        # rates are calibrated so that minute lands on the per-minute
        # rate — the value pricing.py defines.
        cost = GPT_REALTIME._credits_for_voice(
            VoiceUsage(
                duration_seconds=60,
                audio_input_tokens=600,
                audio_output_tokens=1200,
            ),
        )
        self.assertEqual(cost, VOICE_CREDITS_PER_MINUTE)

    def test_audio_only_partial_input(self) -> None:
        # Smaller token-split sanity check. Derived from the live rates
        # rather than pinned: these numbers used to be arithmetic done
        # against an 80-credit minute, so a price change failed them
        # for no reason and invited an edit that would have hidden a
        # real formula regression.
        rt = GPT_REALTIME.realtime
        expected = math.ceil(
            0.15 * rt.audio_credits_per_kilo_input
            + 0.15 * rt.audio_credits_per_kilo_output
        )
        cost = GPT_REALTIME._credits_for_voice(
            VoiceUsage(
                duration_seconds=60,
                audio_input_tokens=150,
                audio_output_tokens=150,
            ),
        )
        self.assertEqual(cost, expected)

    def test_text_tokens_cheaper_than_audio(self) -> None:
        # Text rates stay proportional to audio (matches OpenAI's
        # actual ratio), and text must stay strictly cheaper — that
        # relationship is the point, not the arithmetic.
        rt = GPT_REALTIME.realtime
        expected = math.ceil(
            0.15 * rt.text_credits_per_kilo_input
            + 0.15 * rt.text_credits_per_kilo_output
        )
        cost = GPT_REALTIME._credits_for_voice(
            VoiceUsage(
                duration_seconds=60,
                text_input_tokens=150,
                text_output_tokens=150,
            ),
        )
        self.assertEqual(cost, expected)
        self.assertLess(rt.text_credits_per_kilo_input,
                        rt.audio_credits_per_kilo_input)

    def test_token_path_wins_over_duration(self) -> None:
        # Long duration is irrelevant when tokens are present — only
        # tokens price the call.
        cost = GPT_REALTIME._credits_for_voice(
            VoiceUsage(
                duration_seconds=600,  # ten minutes on the minute path
                audio_input_tokens=100,
                audio_output_tokens=100,
            ),
        )
        rt = GPT_REALTIME.realtime
        expected = math.ceil(
            0.1 * rt.audio_credits_per_kilo_input
            + 0.1 * rt.audio_credits_per_kilo_output
        )
        self.assertEqual(cost, expected)
        # The whole point: a few tokens cost far less than ten minutes.
        self.assertLess(cost, 10 * VOICE_CREDITS_PER_MINUTE)

    def test_minute_fallback_when_no_tokens(self) -> None:
        # No token data → fall back to minute pricing.
        cost = GPT_REALTIME._credits_for_voice(
            VoiceUsage(duration_seconds=120),
        )
        self.assertEqual(cost, 2 * GPT_REALTIME.realtime.credits_per_minute)

    def test_empty_usage_is_zero(self) -> None:
        cost = GPT_REALTIME._credits_for_voice(VoiceUsage())
        self.assertEqual(cost, 0)
