"""Unit tests for `TokenLedger`: write + aggregate."""

from __future__ import annotations

from django.test import TestCase

from apps.projects.models import Project
from apps.users.models import CustomUser

from apps.ai.models import (
    AgentRun,
    Conversation,
    ConversationKind,
    LLMUsage,
    LLMUsageKind,
)
from apps.ai.framework.models import get_model
from apps.ai.framework.models.base import ChatUsage
from apps.ai.framework.models.usage import TokenLedger
from apps.ai.framework.models.usage_scope import UsageScope


def _seed() -> tuple[CustomUser, Project, Conversation, AgentRun]:
    user = CustomUser.objects.create_user(
        email='apprentice@example.com', password='hunter22',
        first_name='Apprentice',
    )
    project = Project.objects.create(
        user=user, name='Lendkit', archetype='startup-senior',
        specialization='fullstack', setup_path='new',
    )
    convo = Conversation.objects.create(
        kind=ConversationKind.ONE_TO_ONE, project=project,
    )
    run = AgentRun.objects.create(conversation=convo, agent_slug='adaeze')
    return user, project, convo, run


class TokenLedgerWriteTests(TestCase):
    def test_should_persist_a_row_with_all_scope_fields_set(self) -> None:
        user, project, convo, run = _seed()
        ledger = TokenLedger()
        usage = ledger.record(
            scope=UsageScope(
                user=user, project=project, conversation=convo, agent_run=run,
            ),
            kind=LLMUsageKind.AGENT_TURN,
            provider='anthropic',
            model='claude-opus-4-7',
            input_tokens=120,
            output_tokens=45,
        )
        usage.refresh_from_db()
        self.assertEqual(usage.user, user)
        self.assertEqual(usage.project, project)
        self.assertEqual(usage.conversation, convo)
        self.assertEqual(usage.agent_run, run)
        self.assertEqual(usage.kind, LLMUsageKind.AGENT_TURN)
        self.assertEqual(usage.total_tokens, 165)

    def test_should_persist_a_row_when_only_user_is_known(self) -> None:
        user, _, _, _ = _seed()
        TokenLedger().record(
            scope=UsageScope(user=user),
            kind=LLMUsageKind.CHANNEL_ROUTER,
            provider='anthropic',
            model='claude-haiku-4-5',
            input_tokens=10, output_tokens=2,
        )
        row = LLMUsage.objects.get()
        self.assertEqual(row.user, user)
        self.assertIsNone(row.conversation)


class TokenLedgerAggregateTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.convo, self.run = _seed()
        self.ledger = TokenLedger()

    def _record(self, *, kind, model, in_t, out_t) -> None:
        self.ledger.record(
            scope=UsageScope(
                user=self.user, project=self.project, conversation=self.convo,
            ),
            kind=kind, provider='anthropic', model=model,
            input_tokens=in_t, output_tokens=out_t,
        )

    def test_totals_for_conversation_sums_across_kinds_and_models(self) -> None:
        self._record(kind=LLMUsageKind.AGENT_TURN,
                     model='claude-opus-4-7', in_t=100, out_t=20)
        self._record(kind=LLMUsageKind.AGENT_TURN,
                     model='claude-opus-4-7', in_t=80, out_t=15)
        self._record(kind=LLMUsageKind.CHANNEL_ROUTER,
                     model='claude-haiku-4-5', in_t=12, out_t=3)

        totals = self.ledger.totals_for_conversation(self.convo)
        self.assertEqual(totals.input_tokens, 192)
        self.assertEqual(totals.output_tokens, 38)
        self.assertEqual(
            totals.by_model['claude-opus-4-7'], (180, 35),
        )
        self.assertEqual(
            totals.by_kind[LLMUsageKind.CHANNEL_ROUTER], (12, 3),
        )

    def test_totals_for_user_filters_to_that_user(self) -> None:
        other = CustomUser.objects.create_user(
            email='other@example.com', password='hunter22', first_name='Other',
        )
        # Same conversation, but billed to `other`.
        LLMUsage.objects.create(
            user=other, conversation=self.convo,
            provider='anthropic', model='claude-opus-4-7',
            kind=LLMUsageKind.AGENT_TURN,
            input_tokens=999, output_tokens=999,
        )
        self._record(kind=LLMUsageKind.AGENT_TURN,
                     model='claude-opus-4-7', in_t=50, out_t=10)

        totals = self.ledger.totals_for_user(self.user)
        self.assertEqual(totals.input_tokens, 50)
        self.assertEqual(totals.output_tokens, 10)


class TokenLedgerCogsTelemetryTests(TestCase):
    """Cache fields + provider_cost_usd_micros write-through."""

    def setUp(self) -> None:
        self.user, self.project, self.convo, _ = _seed()
        self.ledger = TokenLedger()

    def test_record_persists_cache_fields(self) -> None:
        usage = self.ledger.record(
            scope=UsageScope(user=self.user),
            kind=LLMUsageKind.AGENT_TURN,
            provider='anthropic', model='claude-sonnet-4-6',
            input_tokens=200, output_tokens=100,
            cached_input_tokens=500,
            cache_creation_input_tokens=50,
        )
        usage.refresh_from_db()
        self.assertEqual(usage.cached_input_tokens, 500)
        self.assertEqual(usage.cache_creation_input_tokens, 50)

    def test_record_computes_provider_cost_from_catalog_rates(self) -> None:
        # DeepSeek Flash: 1000 in × $0.00014/1K + 500 out × $0.00028/1K
        #   = $0.00014 + $0.00014 = $0.00028 = 280 micros.
        usage = self.ledger.record(
            scope=UsageScope(user=self.user),
            kind=LLMUsageKind.AGENT_TURN,
            provider='deepseek', model='deepseek-v4-flash',
            input_tokens=1_000, output_tokens=500,
        )
        usage.refresh_from_db()
        self.assertEqual(usage.provider_cost_usd_micros, 280)

    def test_record_computes_zero_cost_for_unknown_model(self) -> None:
        # Unknown model — telemetry should record the row with zero
        # cost rather than block the call. Margin-watch queries can
        # surface zero-cost rows as "needs catalog attention".
        usage = self.ledger.record(
            scope=UsageScope(user=self.user),
            kind=LLMUsageKind.AGENT_TURN,
            provider='openai', model='gpt-future-9000',
            input_tokens=1_000, output_tokens=500,
        )
        usage.refresh_from_db()
        self.assertEqual(usage.provider_cost_usd_micros, 0)

    def test_total_tokens_includes_cache_columns(self) -> None:
        usage = self.ledger.record(
            scope=UsageScope(user=self.user),
            kind=LLMUsageKind.AGENT_TURN,
            provider='anthropic', model='claude-sonnet-4-6',
            input_tokens=10, output_tokens=20,
            cached_input_tokens=30, cache_creation_input_tokens=40,
        )
        self.assertEqual(usage.total_tokens, 100)


class TokenLedgerVoiceWriteTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.convo, _ = _seed()
        self.ledger = TokenLedger()

    def test_record_voice_writes_voice_settlement_row_with_cost(self) -> None:
        # Token-mode: 600 audio in × $0.010/1K + 1200 audio out × $0.020/1K
        # = $0.030 → 30,000 micros.
        usage = self.ledger.record_voice(
            scope=UsageScope(user=self.user, conversation=self.convo),
            provider='openai', model='gpt-realtime-mini',
            audio_input_tokens=600,
            audio_output_tokens=1_200,
        )
        usage.refresh_from_db()
        self.assertEqual(usage.kind, LLMUsageKind.VOICE_SETTLEMENT)
        self.assertEqual(usage.user, self.user)
        self.assertEqual(usage.conversation, self.convo)
        self.assertEqual(usage.input_tokens, 600)
        self.assertEqual(usage.output_tokens, 1_200)
        self.assertEqual(usage.provider_cost_usd_micros, 30_000)

    def test_record_voice_falls_back_to_per_minute_cost(self) -> None:
        # No tokens — 120 sec × $0.054/min = $0.108 → 108,000 micros.
        usage = self.ledger.record_voice(
            scope=UsageScope(user=self.user),
            provider='openai', model='gpt-realtime-mini',
            duration_seconds=120,
        )
        usage.refresh_from_db()
        self.assertEqual(usage.provider_cost_usd_micros, 108_000)


class TokenLedgerEmbeddingWriteTests(TestCase):
    def setUp(self) -> None:
        self.user, _, _, _ = _seed()
        self.ledger = TokenLedger()

    def test_record_embedding_writes_embedding_row(self) -> None:
        usage = self.ledger.record_embedding(
            scope=UsageScope(user=self.user),
            provider='fastembed',
            model='BAAI/bge-small-en-v1.5',
            input_tokens=1_200,
        )
        usage.refresh_from_db()
        self.assertEqual(usage.kind, LLMUsageKind.EMBEDDING)
        self.assertEqual(usage.provider, 'fastembed')
        self.assertEqual(usage.input_tokens, 1_200)
        self.assertEqual(usage.output_tokens, 0)
        self.assertEqual(usage.provider_cost_usd_micros, 0)

    def test_record_embedding_persists_caller_supplied_cost(self) -> None:
        # Future paid provider (e.g. Voyage) would compute its own
        # cost from its response and hand it in.
        usage = self.ledger.record_embedding(
            scope=UsageScope(user=self.user),
            provider='voyage',
            model='voyage-3',
            input_tokens=2_500,
            provider_cost_usd_micros=140,
        )
        usage.refresh_from_db()
        self.assertEqual(usage.provider_cost_usd_micros, 140)


class TokenLedgerRegisterTests(TestCase):
    """`organization` (the payer) + `credits_charged` (the spend) — the
    per-call credit register."""

    def setUp(self) -> None:
        self.user, self.project, self.convo, _ = _seed()
        self.ledger = TokenLedger()

    def test_should_derive_organization_from_the_project(self) -> None:
        from apps.organizations.services import DefaultOrganizationService
        org = DefaultOrganizationService.ensure_for(self.user)
        self.project.organization = org
        self.project.save()
        usage = self.ledger.record(
            scope=UsageScope(user=self.user, project=self.project),
            kind=LLMUsageKind.AGENT_TURN,
            provider='deepseek', model='deepseek-v4-flash',
            input_tokens=1_000, output_tokens=500,
        )
        usage.refresh_from_db()
        self.assertEqual(usage.organization, org)

    def test_should_prefer_an_explicit_scope_organization(self) -> None:
        from apps.organizations.services import DefaultOrganizationService
        org = DefaultOrganizationService.ensure_for(self.user)
        usage = self.ledger.record(
            scope=UsageScope(user=self.user, organization=org),
            kind=LLMUsageKind.AGENT_TURN,
            provider='deepseek', model='deepseek-v4-flash',
            input_tokens=1_000, output_tokens=500,
        )
        usage.refresh_from_db()
        self.assertEqual(usage.organization, org)

    def test_should_derive_organization_from_conversation_project(self) -> None:
        # Project-less calls (voice settlements, embeddings) still
        # attribute to the org that owns the conversation's project.
        from apps.organizations.services import DefaultOrganizationService
        org = DefaultOrganizationService.ensure_for(self.user)
        self.project.organization = org
        self.project.save()
        usage = self.ledger.record_voice(
            scope=UsageScope(user=self.user, conversation=self.convo),
            provider='openai', model='gpt-realtime-mini',
            duration_seconds=60,
        )
        usage.refresh_from_db()
        self.assertEqual(usage.organization, org)

    def test_should_record_credits_charged_from_the_model_formula(self) -> None:
        usage = self.ledger.record(
            scope=UsageScope(user=self.user),
            kind=LLMUsageKind.AGENT_TURN,
            provider='deepseek', model='deepseek-v4-flash',
            input_tokens=1_000, output_tokens=500,
        )
        usage.refresh_from_db()
        expected = get_model('deepseek-v4-flash').credits_for_chat(
            ChatUsage(input_tokens=1_000, output_tokens=500),
        )
        self.assertEqual(usage.credits_charged, expected)

    def test_should_leave_credits_null_for_an_unknown_model(self) -> None:
        usage = self.ledger.record(
            scope=UsageScope(user=self.user),
            kind=LLMUsageKind.AGENT_TURN,
            provider='openai', model='gpt-future-9000',
            input_tokens=1_000, output_tokens=500,
        )
        usage.refresh_from_db()
        self.assertIsNone(usage.credits_charged)
