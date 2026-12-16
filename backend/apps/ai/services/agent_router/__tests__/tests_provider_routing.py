"""Routing provider picks model from AI_PROVIDER — guards against
the previous bug where routing always hit Anthropic regardless of
the configured chat provider."""

from __future__ import annotations

from django.test import SimpleTestCase, override_settings

from apps.ai.framework.models import (
    CLAUDE_HAIKU_45,
    DEEPSEEK_FLASH,
    GPT_4O,
)
from apps.ai.services.agent_router.provider import (
    HaikuRouterProvider,
    LLMRouterProvider,
)


class LLMRouterProviderModelSelectionTests(SimpleTestCase):
    @override_settings(AI_PROVIDER='anthropic')
    def test_anthropic_picks_haiku(self) -> None:
        self.assertEqual(LLMRouterProvider().model, CLAUDE_HAIKU_45.id)
        self.assertEqual(LLMRouterProvider().vendor, 'anthropic')

    @override_settings(AI_PROVIDER='deepseek')
    def test_deepseek_picks_flash(self) -> None:
        self.assertEqual(LLMRouterProvider().model, DEEPSEEK_FLASH.id)
        self.assertEqual(LLMRouterProvider().vendor, 'deepseek')

    @override_settings(AI_PROVIDER='openai')
    def test_openai_picks_gpt_4o(self) -> None:
        self.assertEqual(LLMRouterProvider().model, GPT_4O.id)
        self.assertEqual(LLMRouterProvider().vendor, 'openai')

    @override_settings(AI_PROVIDER='not-a-real-provider')
    def test_unknown_provider_falls_back_to_default(self) -> None:
        """Defensive: an unknown provider should not 500 the router.
        Fall back to the catalog default rather than crash every
        multi-agent chat."""
        provider = LLMRouterProvider()
        # The default chat provider is 'deepseek' — fallback model.
        self.assertEqual(provider.model, DEEPSEEK_FLASH.id)

    def test_explicit_model_overrides_provider_lookup(self) -> None:
        """Injecting an ai_model bypasses the AI_PROVIDER resolution.
        Critical for tests and for any future need to pin a specific
        router model independently of the chat provider."""
        with override_settings(AI_PROVIDER='deepseek'):
            provider = LLMRouterProvider(ai_model=CLAUDE_HAIKU_45)
            self.assertEqual(provider.model, CLAUDE_HAIKU_45.id)


class BackCompatAliasTests(SimpleTestCase):
    def test_haiku_router_provider_is_alias_for_llm_router_provider(self) -> None:
        """Old name kept as alias so external callers don't break in
        the migration window."""
        self.assertIs(HaikuRouterProvider, LLMRouterProvider)


class RouterModelsRegistryTests(SimpleTestCase):
    def test_should_give_every_chat_provider_a_router_model(self) -> None:
        from apps.ai.framework.models.roles import ModelRoles

        for provider in ('anthropic', 'deepseek', 'openai'):
            with self.subTest(provider=provider):
                self.assertTrue(ModelRoles(provider).model(ModelRoles.FAST).id)
