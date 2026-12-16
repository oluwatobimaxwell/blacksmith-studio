"""End-to-end provider routing integration.

Proves the full pipe:

  AI_PROVIDER env  →  agent picks the right model  →  chat turn
                                                       debits credits
                                                       at that model's
                                                       pricing  →  DB
                                                       reflects the
                                                       charge.

The unit tests under `tests_provider_resolver.py`,
`tests_provider_routing.py`, and `tests_enrichment_provider.py`
assert each piece in isolation. The tests here close the loop by
running the whole pipe under each provider and asserting the DB
state matches what the resolved model's pricing should produce.

Voice gets the same treatment for `REALTIME_PROVIDER` — different
env var, different model lookup, same end-to-end claim.

No real LLM API calls happen: chat turns substitute a `_CannedLLM`
stub provider; voice settles credits without minting a session.
"""

from __future__ import annotations

from typing import Any

from django.test import TestCase, override_settings

from apps.billing.__tests__.factories import (
    make_user,
    topup_wallet,
    upgrade_subject_to_plan,
)
from apps.billing.enums import PeriodKind, UsageMetric
from apps.billing.services import BillingSubjectService
from apps.billing.services.usage.usage_repo import UsageRepo
from apps.projects.models import Project

from studio.agent import StudioAgent
from apps.ai.models import (
    AgentRun,
    Conversation,
    ConversationKind,
    ConversationParticipant,
    ParticipantRole,
)
from apps.ai.framework.context import AgentContext
from apps.ai.framework.models import (
    CLAUDE_SONNET_46,
    DEEPSEEK_FLASH,
    GPT_4O,
    GPT_REALTIME,
    VoiceUsage,
)
from utils.pricing import VOICE_CREDITS_PER_MINUTE
from apps.ai.framework.models.provider_resolver import realtime_model_for_provider
from apps.ai.framework.models.providers.base import LLMProvider, ProviderResponse
from apps.ai.framework.runner import AgentRunner


# ── stubs ────────────────────────────────────────────────────────────


class _CannedLLM(LLMProvider):
    """Drop-in `LLMProvider` returning a canned `ProviderResponse`.

    The chat pipe charges based on the resolved `AIModel`'s pricing,
    not the provider's; this stub only needs to produce tokens. Same
    shape as `_StubLLM` in `tests_runner_metering.py`."""

    vendor = 'stub'

    def __init__(self, response: ProviderResponse) -> None:
        self._model = 'stub'
        self._response = response

    def generate(self, **_kwargs: Any) -> ProviderResponse:
        return self._response


# ── shared scaffolding ───────────────────────────────────────────────


def _scaffold(user) -> tuple[Project, Conversation, AgentRun]:
    """Minimum DB rows the runner expects: project, 1:1 conversation
    with the EM, and an `AgentRun` to hang the turn off."""
    project = Project.objects.create(
        user=user, name='Integration',
        archetype='startup-senior', specialization='fullstack',
        setup_path='new',
    )
    conversation = Conversation.objects.create(
        kind=ConversationKind.ONE_TO_ONE,
        project=project, title='With Adaeze',
    )
    ConversationParticipant.objects.create(
        conversation=conversation, user=user,
        role_in_convo=ParticipantRole.OWNER,
    )
    ConversationParticipant.objects.create(
        conversation=conversation, agent_slug='agent',
    )
    run = AgentRun.objects.create(
        conversation=conversation, agent_slug='agent',
    )
    return project, conversation, run


def _read_credit_consumption(subject, period_kind: str) -> int:
    """The `ai_credits` usage counter — what the user has consumed in
    the period, independent of which wallet bucket absorbed it."""
    return UsageRepo().current(
        subject, UsageMetric.AI_CREDITS, period_kind=period_kind,
    )


def _run_one_chat_turn(user, response: ProviderResponse) -> None:
    """Execute one full agent turn with a canned LLM response. The
    runner resolves the model via `StudioAgent().model_for_user(user)`,
    so the active `AI_PROVIDER` (read inside this call) determines
    which model's pricing the metered_turn ends up charging."""
    project, conversation, run = _scaffold(user)
    ctx = AgentContext(
        user=user, project=project,
        conversation=conversation, run=run,
    )
    AgentRunner(StudioAgent(), ctx, provider=_CannedLLM(response)).execute(
        [{'type': 'text', 'text': 'hi'}],
    )


# Common 5K-in / 5K-out turn used across the chat tests. Picked so
# different providers' rates produce visibly different charges:
#   Sonnet / DeepSeek Flash  (0.3 / 1.5)  → ceil(1.5 + 7.5)   = 9
#   Opus / DeepSeek Pro      (varies)     → see per-test math
#   GPT-4o                   (0.25 / 1.0) → ceil(1.25 + 5.0)  = 7
_BIG_TURN_RESPONSE = ProviderResponse(
    content_blocks=[{'type': 'text', 'text': 'ok'}],
    stop_reason='end_turn',
    input_tokens=5000, output_tokens=5000,
)


# ── chat integration ─────────────────────────────────────────────────


@override_settings(BILLING_ENABLED=True)
class ChatTurnPerProviderTests(TestCase):
    """Each `AI_PROVIDER` value → the EM picks the right model AND
    the chat turn debits credits at that model's pricing."""

    def setUp(self) -> None:
        self.user = make_user(email='chat-integration@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        # Bump to Basic so the monthly bundle has room — Trial is the
        # default sub for new users but has monthly_credits=0.
        upgrade_subject_to_plan(self.subject, 'plus')
        topup_wallet(self.subject, 100)  # plenty of credits for any turn

    def test_anthropic_free_tier_uses_sonnet_and_charges_sonnet_rate(self) -> None:
        """AI_PROVIDER=anthropic + free plan → Sonnet (3/15 per kilo)
        → 5K-in/5K-out turn = 15 + 75 = 90 credits."""
        with override_settings(AI_PROVIDER='anthropic'):
            self.assertEqual(
                StudioAgent().model_for_user(self.user), CLAUDE_SONNET_46,
            )
            _run_one_chat_turn(self.user, _BIG_TURN_RESPONSE)

        self.assertEqual(
            _read_credit_consumption(self.subject, PeriodKind.MONTH), 90,
        )

    def test_deepseek_free_tier_uses_flash_and_charges_flash_rate(self) -> None:
        """AI_PROVIDER=deepseek + free plan → DeepSeek V4 Flash
        (0.3/1.5 per kilo) → 5K-in/5K-out turn = 1.5 + 7.5 = 9 credits."""
        with override_settings(AI_PROVIDER='deepseek'):
            self.assertEqual(
                StudioAgent().model_for_user(self.user), DEEPSEEK_FLASH,
            )
            _run_one_chat_turn(self.user, _BIG_TURN_RESPONSE)

        self.assertEqual(
            _read_credit_consumption(self.subject, PeriodKind.MONTH), 9,
        )

    def test_openai_free_tier_uses_gpt_4o_and_charges_gpt_4o_rate(self) -> None:
        """AI_PROVIDER=openai → GPT-4o (2.5/10 per kilo)
        → ceil(12.5 + 50) = 63 credits. A charge unlike Sonnet's or
        Flash's proves the resolved model's pricing, not the
        provider's stub, drove the debit."""
        with override_settings(AI_PROVIDER='openai'):
            self.assertEqual(StudioAgent().model_for_user(self.user), GPT_4O)
            _run_one_chat_turn(self.user, _BIG_TURN_RESPONSE)

        self.assertEqual(
            _read_credit_consumption(self.subject, PeriodKind.MONTH), 63,
        )


# ── voice integration ────────────────────────────────────────────────


@override_settings(BILLING_ENABLED=True, REALTIME_PROVIDER='openai')
class RealtimeSettlementPerProviderTests(TestCase):
    """`REALTIME_PROVIDER` env → `realtime_model_for_provider()`
    resolves the right voice model → `settle_voice` debits credits
    at that model's per-minute rate."""

    def setUp(self) -> None:
        self.user = make_user(email='voice-integration@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        upgrade_subject_to_plan(self.subject, 'plus')
        topup_wallet(self.subject, 100)

    def test_openai_resolves_to_gpt_realtime(self) -> None:
        """The resolver returns the OpenAI realtime model identity —
        and that's the same object the settlement path uses."""
        self.assertIs(realtime_model_for_provider(), GPT_REALTIME)

    def test_settle_voice_charges_per_minute_rate(self) -> None:
        """A 90-second call rounds up to 2 minutes → 2 × the per-minute
        rate consumed."""
        model = realtime_model_for_provider()
        model.settle_voice(self.user, VoiceUsage(duration_seconds=90))

        self.assertEqual(
            _read_credit_consumption(self.subject, PeriodKind.MONTH),
            2 * VOICE_CREDITS_PER_MINUTE,
        )


@override_settings(BILLING_ENABLED=True)
class ProviderDialDecouplingTests(TestCase):
    """`AI_PROVIDER` and `REALTIME_PROVIDER` are independent dials —
    flipping the chat provider must not change the voice resolution
    or vice versa. This is the contract the two env vars exist to
    enforce; a regression here would mean we accidentally fused them."""

    def test_chat_on_deepseek_keeps_voice_on_openai(self) -> None:
        with override_settings(
            AI_PROVIDER='deepseek', REALTIME_PROVIDER='openai',
        ):
            user = make_user(email='dial-decouple@x.io')
            self.assertEqual(
                StudioAgent().model_for_user(user), DEEPSEEK_FLASH,
            )
            self.assertIs(realtime_model_for_provider(), GPT_REALTIME)

    def test_chat_on_anthropic_still_keeps_voice_on_openai(self) -> None:
        with override_settings(
            AI_PROVIDER='anthropic', REALTIME_PROVIDER='openai',
        ):
            user = make_user(email='dial-decouple-2@x.io')
            self.assertEqual(
                StudioAgent().model_for_user(user), CLAUDE_SONNET_46,
            )
            self.assertIs(realtime_model_for_provider(), GPT_REALTIME)
