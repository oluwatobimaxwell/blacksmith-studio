from __future__ import annotations

from unittest.mock import MagicMock, patch

from django.test import TestCase, override_settings

from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser

from apps.ai.models import LLMUsage, LLMUsageKind
from apps.ai.framework.models.usage_scope import UsageScope


@override_settings(ANTHROPIC_API_KEY='test-key')
class AnthropicProviderUsageRecordingTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='reply@example.com', password='hunter22', first_name='Tobi',
        )
        self.project = Project.objects.create(
            user=self.user, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )

    def _make_provider(self):
        from apps.ai.framework.models.providers.anthropic import AnthropicProvider
        return AnthropicProvider()

    def _fake_response(self, *, input_tokens: int = 17, output_tokens: int = 4):
        response = MagicMock()
        response.content = []
        response.stop_reason = 'end_turn'
        response.usage = MagicMock(
            input_tokens=input_tokens, output_tokens=output_tokens,
        )
        return response

    def test_should_record_usage_when_scope_provided(self) -> None:
        provider = self._make_provider()
        with patch.object(
            provider._client.messages, 'create',
            return_value=self._fake_response(input_tokens=21, output_tokens=8),
        ):
            provider.generate(
                system='sys',
                messages=[{'role': 'user', 'content': 'hi'}],
                tools=[],
                max_tokens=128,
                usage_scope=UsageScope(user=self.user, project=self.project),
                usage_kind=LLMUsageKind.AGENT_TURN,
            )
        usages = list(LLMUsage.objects.all())
        self.assertEqual(len(usages), 1)
        self.assertEqual(usages[0].kind, LLMUsageKind.AGENT_TURN)
        self.assertEqual(usages[0].provider, 'anthropic')
        self.assertEqual(usages[0].input_tokens, 21)
        self.assertEqual(usages[0].output_tokens, 8)
        self.assertEqual(usages[0].user, self.user)

    def test_should_skip_usage_when_scope_omitted(self) -> None:
        provider = self._make_provider()
        with patch.object(
            provider._client.messages, 'create',
            return_value=self._fake_response(),
        ):
            provider.generate(
                system='sys',
                messages=[{'role': 'user', 'content': 'hi'}],
                tools=[],
            )
        self.assertEqual(LLMUsage.objects.count(), 0)

    def test_should_default_kind_to_agent_turn(self) -> None:
        provider = self._make_provider()
        with patch.object(
            provider._client.messages, 'create',
            return_value=self._fake_response(),
        ):
            provider.generate(
                system='sys',
                messages=[{'role': 'user', 'content': 'hi'}],
                tools=[],
                usage_scope=UsageScope(user=self.user, project=self.project),
            )
        self.assertEqual(
            LLMUsage.objects.values_list('kind', flat=True).first(),
            LLMUsageKind.AGENT_TURN,
        )
