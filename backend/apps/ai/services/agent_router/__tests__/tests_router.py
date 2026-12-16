from __future__ import annotations

import random

from django.test import TestCase

from apps.projects.models import Project
from apps.users.models import CustomUser

from apps.ai.models import LLMUsage, LLMUsageKind
from apps.ai.framework.models.usage_scope import UsageScope
from apps.ai.services.agent_router.candidate import AgentCandidate
from apps.ai.services.agent_router.decision import RoutingVia
from apps.ai.services.agent_router.provider import RouterDecision
from apps.ai.services.agent_router.request import RoutingRequest
from apps.ai.services.agent_router.router import AgentRouter


class _StubProvider:
    model = 'stub-model'

    def __init__(
        self,
        *,
        slug: str = '',
        confidence: float = 0.9,
        reason: str = 'stub',
        input_tokens: int = 7,
        output_tokens: int = 2,
        exc: type[BaseException] | None = None,
    ) -> None:
        self._decision = RouterDecision(
            slug=slug, confidence=confidence, reason=reason,
            input_tokens=input_tokens, output_tokens=output_tokens,
        )
        self._exc = exc
        self.last_prompt: str | None = None
        self.last_valid_slugs: list[str] | None = None
        self.last_usage_scope = None
        self.last_usage_kind = None
        self.call_count: int = 0

    def decide(self, *, prompt: str, valid_slugs: list[str], usage_scope=None, usage_kind=None) -> RouterDecision:
        self.call_count += 1
        self.last_prompt = prompt
        self.last_valid_slugs = list(valid_slugs)
        self.last_usage_scope = usage_scope
        self.last_usage_kind = usage_kind
        if self._exc is not None:
            raise self._exc('stubbed failure')
        return self._decision


_CANDIDATES = [
    AgentCandidate(slug='em', name='Adaeze', role='Engineering Manager', intro=''),
    AgentCandidate(slug='marcus', name='Marcus', role='Senior Backend Engineer', intro=''),
    AgentCandidate(slug='naledi', name='Naledi', role='Product Manager', intro=''),
]


def _seeded_rng() -> random.Random:
    return random.Random(0)


class AgentRouterExplicitStageTests(TestCase):
    def test_should_short_circuit_when_explicit_target_matches_candidate(self) -> None:
        provider = _StubProvider(slug='IGNORED')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='handle this',
            candidates=_CANDIDATES,
            explicit_target='marcus',
        ))
        self.assertEqual(decision.slug, 'marcus')
        self.assertEqual(decision.via, RoutingVia.EXPLICIT)
        self.assertEqual(provider.call_count, 0)

    def test_should_ignore_explicit_target_when_unknown(self) -> None:
        provider = _StubProvider(slug='em')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='handle this',
            candidates=_CANDIDATES,
            explicit_target='ghost',
        ))
        self.assertEqual(decision.via, RoutingVia.LLM)


class AgentRouterSingleCandidateStageTests(TestCase):
    def test_should_short_circuit_with_one_candidate(self) -> None:
        provider = _StubProvider(slug='IGNORED')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='anything',
            candidates=[_CANDIDATES[0]],
        ))
        self.assertEqual(decision.slug, 'em')
        self.assertEqual(decision.via, RoutingVia.SINGLE_CANDIDATE)
        self.assertEqual(provider.call_count, 0)


class AgentRouterMentionStageTests(TestCase):
    def test_should_pick_first_valid_mention(self) -> None:
        provider = _StubProvider(slug='IGNORED')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='hey @marcus could you do this?',
            candidates=_CANDIDATES,
        ))
        self.assertEqual(decision.slug, 'marcus')
        self.assertEqual(decision.via, RoutingVia.MENTION)
        self.assertEqual(provider.call_count, 0)

    def test_should_skip_mention_stage_when_disabled(self) -> None:
        provider = _StubProvider(slug='em')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='hey @marcus could you do this?',
            candidates=_CANDIDATES,
            parse_mentions=False,
        ))
        self.assertEqual(decision.via, RoutingVia.LLM)

    def test_should_ignore_unknown_mentions(self) -> None:
        provider = _StubProvider(slug='em')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='hey @ghost can you help?',
            candidates=_CANDIDATES,
        ))
        self.assertEqual(decision.via, RoutingVia.LLM)


class AgentRouterNameMatchStageTests(TestCase):
    """The deterministic addressed-by-name fast path. Channel routing
    enables it so voice users saying 'Tunde, …' route to Tunde without
    burning an LLM call (and without depending on the LLM to do the
    right thing under ambiguity)."""

    def test_should_pick_addressed_candidate_by_name(self) -> None:
        # Mentions are off (channel meeting style) so the stage that
        # would otherwise pre-empt this can't.
        provider = _StubProvider(slug='IGNORED')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='Marcus, what do you think about the migration?',
            candidates=_CANDIDATES,
            parse_mentions=False,
            match_by_name=True,
        ))
        self.assertEqual(decision.slug, 'marcus')
        self.assertEqual(decision.via, RoutingVia.NAME_MATCH)
        self.assertEqual(provider.call_count, 0)

    def test_should_fall_through_to_llm_when_no_name_matches(self) -> None:
        provider = _StubProvider(slug='em')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='what about deploys',
            candidates=_CANDIDATES,
            parse_mentions=False,
            match_by_name=True,
        ))
        self.assertEqual(decision.via, RoutingVia.LLM)

    def test_should_be_off_by_default(self) -> None:
        # A request that doesn't opt in must NOT name-match — keeps
        # the default behaviour for non-voice routing surfaces.
        provider = _StubProvider(slug='em')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='Marcus, what about deploys',
            candidates=_CANDIDATES,
            parse_mentions=False,
        ))
        self.assertEqual(decision.via, RoutingVia.LLM)


class AgentRouterLLMStageTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='captain@example.com', password='hunter22', first_name='Cap',
        )
        self.project = Project.objects.create(
            user=self.user, name='Lendkit', archetype='startup-senior',
            specialization='fullstack', setup_path='new',
        )

    def test_should_return_llm_decision_when_slug_matches_candidate(self) -> None:
        provider = _StubProvider(slug='marcus')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='backend perf issue',
            candidates=_CANDIDATES,
        ))
        self.assertEqual(decision.slug, 'marcus')
        self.assertEqual(decision.via, RoutingVia.LLM)
        self.assertAlmostEqual(decision.confidence, 0.9)

    def test_should_classify_special_exit(self) -> None:
        provider = _StubProvider(slug='general')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='hey team',
            candidates=_CANDIDATES,
            special_exits=('general', 'needs_clarification'),
        ))
        self.assertEqual(decision.slug, 'general')
        self.assertEqual(decision.via, RoutingVia.SPECIAL_EXIT)

    def test_should_return_unroutable_when_provider_returns_unknown_slug(self) -> None:
        provider = _StubProvider(slug='ghost')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='anything',
            candidates=_CANDIDATES,
        ))
        self.assertIsNone(decision.slug)
        self.assertEqual(decision.via, RoutingVia.UNROUTABLE)

    def test_should_return_unroutable_when_provider_raises(self) -> None:
        provider = _StubProvider(exc=RuntimeError)
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='anything',
            candidates=_CANDIDATES,
        ))
        self.assertIsNone(decision.slug)
        self.assertEqual(decision.via, RoutingVia.UNROUTABLE)

    def test_should_forward_scope_and_kind_to_provider(self) -> None:
        provider = _StubProvider(slug='em')
        scope = UsageScope(user=self.user, project=self.project)
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        router.route(RoutingRequest(
            instruction='planning?',
            candidates=_CANDIDATES,
            scope=scope,
        ))
        self.assertIs(provider.last_usage_scope, scope)
        self.assertEqual(provider.last_usage_kind, LLMUsageKind.CHANNEL_ROUTER)

    def test_should_forward_no_scope_when_request_has_none(self) -> None:
        provider = _StubProvider(slug='em')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        router.route(RoutingRequest(
            instruction='planning?',
            candidates=_CANDIDATES,
        ))
        self.assertIsNone(provider.last_usage_scope)

    def test_should_skip_usage_when_provider_failed(self) -> None:
        # Provider raises before any usage could be recorded; nothing
        # should land in LLMUsage.
        provider = _StubProvider(exc=RuntimeError)
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='anything',
            candidates=_CANDIDATES,
            scope=UsageScope(user=self.user, project=self.project),
        ))
        self.assertEqual(LLMUsage.objects.count(), 0)
        self.assertIsNone(decision.slug)


class AgentRouterPromptTests(TestCase):
    def test_should_render_roster_with_slug_name_role(self) -> None:
        provider = _StubProvider(slug='em')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        router.route(RoutingRequest(
            instruction='anything',
            context='Channel topic: Q3 plans',
            candidates=_CANDIDATES,
        ))
        prompt = provider.last_prompt or ''
        # slug + display name + role — gives the LLM enough signal to
        # match user intent to the actual person, not just a slug.
        self.assertIn('em (Adaeze) — Engineering Manager', prompt)
        self.assertIn('marcus (Marcus) — Senior Backend Engineer', prompt)
        self.assertIn('Q3 plans', prompt)

    def test_should_append_intro_when_persona_provides_one(self) -> None:
        provider = _StubProvider(slug='em')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        # Two candidates so the single-candidate short-circuit doesn't
        # pre-empt the LLM stage that renders the prompt.
        router.route(RoutingRequest(
            instruction='anything',
            candidates=[
                AgentCandidate(
                    slug='em', name='Adaeze',
                    role='Engineering Manager',
                    intro="Hi, I run the team's tech direction.",
                ),
                AgentCandidate(
                    slug='marcus', name='Marcus',
                    role='Senior Backend Engineer', intro='',
                ),
            ],
        ))
        prompt = provider.last_prompt or ''
        self.assertIn(
            "Hi, I run the team's tech direction.", prompt,
        )

    def test_should_document_special_exits_when_provided(self) -> None:
        provider = _StubProvider(slug='em')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        router.route(RoutingRequest(
            instruction='anything',
            candidates=_CANDIDATES,
            special_exits=('general', 'needs_clarification'),
        ))
        prompt = provider.last_prompt or ''
        self.assertIn('general', prompt)
        self.assertIn('needs_clarification', prompt)

    def test_should_omit_special_exits_section_when_empty(self) -> None:
        provider = _StubProvider(slug='em')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        router.route(RoutingRequest(
            instruction='anything',
            candidates=_CANDIDATES,
        ))
        prompt = provider.last_prompt or ''
        self.assertNotIn('Special choices', prompt)

    def test_should_shuffle_roster_per_call(self) -> None:
        ordered = [
            AgentCandidate(slug=f'a{i}', name=f'A{i}', role='Role', intro='')
            for i in range(8)
        ]
        provider = _StubProvider(slug='a0')
        router = AgentRouter(provider=provider, rng=random.Random(42))
        router.route(RoutingRequest(
            instruction='anything',
            candidates=ordered,
        ))
        slugs = provider.last_valid_slugs or []
        self.assertNotEqual(slugs, [c.slug for c in ordered])


class AgentRouterUnroutableTests(TestCase):
    def test_should_return_unroutable_with_no_candidates(self) -> None:
        provider = _StubProvider(slug='em')
        router = AgentRouter(provider=provider, rng=_seeded_rng())
        decision = router.route(RoutingRequest(
            instruction='anything',
            candidates=[],
        ))
        self.assertIsNone(decision.slug)
        self.assertEqual(decision.via, RoutingVia.UNROUTABLE)
        self.assertEqual(provider.call_count, 0)
