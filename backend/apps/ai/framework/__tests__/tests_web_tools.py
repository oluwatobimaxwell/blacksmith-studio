"""Native web search (provider-injected) + fetching a page.

Covers: web_search injection into the provider call, the runner resuming
on pause_turn, the serializer stripping server-tool blocks across role
boundaries, and the SSRF-guarded URL fetcher.
"""

from __future__ import annotations

from typing import Any
from unittest import mock

from django.test import SimpleTestCase, TestCase, override_settings

from apps.ai.services.url_fetcher import WebFetcher, WebFetchError
from apps.ai.framework.context import AgentContext
from apps.ai.framework.models.providers.anthropic import AnthropicProvider
from apps.ai.framework.models.providers.base import LLMProvider, ProviderResponse
from apps.ai.framework.models.providers.deepseek import DeepSeekProvider
from apps.ai.framework.runner.history_serializer import HistorySerializer


# ── web_search injection ──────────────────────────────────────────────


@override_settings(ANTHROPIC_API_KEY='x', DEEPSEEK_API_KEY='x')
class WebSearchInjectionTests(SimpleTestCase):
    def test_should_append_web_search_to_the_agents_tools(self) -> None:
        provider = AnthropicProvider()
        custom = {'name': 'read_project', 'input_schema': {}}
        out = provider._with_web_search([custom])
        self.assertEqual(out[0], custom)
        self.assertEqual(out[-1]['name'], 'web_search')
        self.assertEqual(out[-1]['type'], 'web_search_20250305')

    def test_should_inject_even_when_agent_has_no_tools(self) -> None:
        out = AnthropicProvider()._with_web_search([])
        self.assertEqual([t['name'] for t in out], ['web_search'])

    def test_should_respect_the_disable_flag(self) -> None:
        provider = AnthropicProvider()
        provider.web_search_enabled = False
        self.assertEqual(provider._with_web_search([{'name': 't'}]), [{'name': 't'}])

    def test_deepseek_inherits_the_injection(self) -> None:
        # DeepSeek runs the same Anthropic-compatible endpoint, so the
        # cheap default fleet gets web search for free.
        out = DeepSeekProvider()._with_web_search([])
        self.assertEqual([t['name'] for t in out], ['web_search'])


# ── runner resumes on pause_turn ──────────────────────────────────────


class _SeqLLM(LLMProvider):
    """Yields a scripted sequence of responses across generate() calls."""

    vendor = 'stub'

    def __init__(self, responses: list[ProviderResponse]) -> None:
        self._model = 'stub'
        self._responses = responses
        self.calls = 0

    def generate(self, **_kwargs: Any) -> ProviderResponse:
        r = self._responses[min(self.calls, len(self._responses) - 1)]
        self.calls += 1
        return r


def _resp(stop_reason: str, blocks: list[dict[str, Any]]) -> ProviderResponse:
    return ProviderResponse(
        content_blocks=blocks, stop_reason=stop_reason,
        input_tokens=10, output_tokens=5,
    )


class RunnerPauseTurnTests(TestCase):
    def test_should_resume_on_pause_turn_then_return_final(self) -> None:
        from apps.billing.__tests__.factories import make_user
        from apps.projects.models import Project

        from studio.agent import StudioAgent
        from apps.ai.models import (
            AgentRun,
            Conversation,
            ConversationKind,
            ConversationParticipant,
            ParticipantRole,
        )
        from apps.ai.framework.runner import AgentRunner

        user = make_user(email='pause@x.io')
        project = Project.objects.create(
            user=user, name='Lendkit', archetype='startup-senior',
            specialization='fullstack', setup_path='new',
        )
        conversation = Conversation.objects.create(
            kind=ConversationKind.ONE_TO_ONE, project=project, title='c',
        )
        ConversationParticipant.objects.create(
            conversation=conversation, user=user,
            role_in_convo=ParticipantRole.OWNER,
        )
        ConversationParticipant.objects.create(
            conversation=conversation, agent_slug='agent',
        )
        run = AgentRun.objects.create(conversation=conversation, agent_slug='agent')
        ctx = AgentContext(
            user=user, project=project, conversation=conversation, run=run,
        )
        stub = _SeqLLM([
            _resp('pause_turn', [
                {'type': 'server_tool_use', 'name': 'web_search', 'id': 's1',
                 'input': {'query': 'x'}},
            ]),
            _resp('end_turn', [{'type': 'text', 'text': 'the answer'}]),
        ])

        final = AgentRunner(StudioAgent(), ctx, provider=stub).execute(
            [{'type': 'text', 'text': 'hi'}],
        )

        # Paused once, resumed, then returned the end_turn message — a
        # single generate() would have truncated at pause_turn.
        self.assertEqual(stub.calls, 2)
        self.assertEqual(final.stop_reason, 'end_turn')


# ── serializer strips server-tool blocks across role boundaries ───────


class SerializerStripTests(SimpleTestCase):
    def test_should_strip_server_tool_blocks_when_demoting_to_user(self) -> None:
        blocks = [
            {'type': 'server_tool_use', 'name': 'web_search', 'id': 's1'},
            {'type': 'web_search_tool_result', 'content': [{'url': 'x'}]},
            {'type': 'text', 'text': 'the answer'},
        ]
        kept = HistorySerializer._strip_assistant_only_blocks(blocks)
        self.assertEqual(kept, [{'type': 'text', 'text': 'the answer'}])


# ── SSRF-guarded fetcher ──────────────────────────────────────────────


class SsrfGuardTests(SimpleTestCase):
    def setUp(self) -> None:
        self.fetcher = WebFetcher()

    def test_should_reject_a_non_http_scheme(self) -> None:
        with self.assertRaises(WebFetchError):
            self.fetcher._require_http('ftp://example.com/x')

    def test_should_reject_loopback_private_and_metadata(self) -> None:
        for host in (
            'http://127.0.0.1/', 'http://10.0.0.5/', 'http://192.168.1.1/',
            'http://169.254.169.254/latest/', 'http://[::1]/',
        ):
            with self.assertRaises(WebFetchError):
                self.fetcher._assert_public_host(host)

    def test_should_reject_a_host_that_does_not_resolve(self) -> None:
        with mock.patch(
            'apps.ai.services.url_fetcher.web_fetcher.socket.getaddrinfo',
            side_effect=OSError('nope'),
        ):
            with self.assertRaises(WebFetchError):
                self.fetcher._assert_public_host('http://nonexistent.invalid/')

    def test_should_extract_title_and_strip_scripts(self) -> None:
        title, text = WebFetcher._html_to_text(
            '<html><head><title>Hi &amp; Bye</title></head>'
            '<body><script>evil()</script><p>Hello  world</p></body></html>',
        )
        self.assertEqual(title, 'Hi & Bye')
        self.assertIn('Hello world', text)
        self.assertNotIn('evil()', text)
