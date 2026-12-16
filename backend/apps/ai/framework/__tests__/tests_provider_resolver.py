"""Unit tests for the provider resolver — chat vs realtime, the two
env-var dials, and the realtime-model lookup table."""

from __future__ import annotations

from django.test import SimpleTestCase, override_settings

from apps.ai.framework.models import GPT_REALTIME
from apps.ai.framework.models.provider_resolver import (
    DEFAULT_CHAT_PROVIDER,
    DEFAULT_REALTIME_PROVIDER,
    UnknownRealtimeProvider,
    configured_provider,
    configured_realtime_provider,
    realtime_model_for_provider,
)


class ConfiguredProviderTests(SimpleTestCase):
    @override_settings(AI_PROVIDER='anthropic')
    def test_reads_setting(self) -> None:
        self.assertEqual(configured_provider(), 'anthropic')

    @override_settings(AI_PROVIDER='DeepSeek  ')
    def test_normalises_case_and_whitespace(self) -> None:
        self.assertEqual(configured_provider(), 'deepseek')

    @override_settings(AI_PROVIDER='')
    def test_falls_back_to_default_when_blank(self) -> None:
        self.assertEqual(configured_provider(), DEFAULT_CHAT_PROVIDER)


class ConfiguredRealtimeProviderTests(SimpleTestCase):
    @override_settings(REALTIME_PROVIDER='openai')
    def test_reads_setting(self) -> None:
        self.assertEqual(configured_realtime_provider(), 'openai')

    @override_settings(REALTIME_PROVIDER='OpenAI')
    def test_normalises_case(self) -> None:
        self.assertEqual(configured_realtime_provider(), 'openai')

    @override_settings(REALTIME_PROVIDER='')
    def test_falls_back_to_default_when_blank(self) -> None:
        self.assertEqual(configured_realtime_provider(), DEFAULT_REALTIME_PROVIDER)

    def test_chat_and_realtime_are_independent(self) -> None:
        """Setting AI_PROVIDER=deepseek must not change the realtime
        provider — the two dials are explicitly decoupled."""
        with override_settings(AI_PROVIDER='deepseek', REALTIME_PROVIDER='openai'):
            self.assertEqual(configured_provider(), 'deepseek')
            self.assertEqual(configured_realtime_provider(), 'openai')


class RealtimeModelForProviderTests(SimpleTestCase):
    def test_openai_resolves_to_gpt_realtime(self) -> None:
        self.assertIs(realtime_model_for_provider('openai'), GPT_REALTIME)

    @override_settings(REALTIME_PROVIDER='openai')
    def test_default_resolves_via_settings(self) -> None:
        self.assertIs(realtime_model_for_provider(), GPT_REALTIME)

    def test_unknown_provider_raises(self) -> None:
        with self.assertRaises(UnknownRealtimeProvider):
            realtime_model_for_provider('not-a-real-provider')

    def test_unknown_provider_message_lists_known(self) -> None:
        with self.assertRaises(UnknownRealtimeProvider) as ctx:
            realtime_model_for_provider('bogus')
        self.assertIn('openai', str(ctx.exception))
