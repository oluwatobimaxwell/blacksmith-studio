"""Tests for the Anthropic provider wrapper.

Two concerns, neither of which exercises the real SDK: upstream-failure
mapping (`APIStatusError` etc. → our typed `ProviderUnavailableError`,
so the view layer returns a clean 503 rather than a 500), and the
cache-breakpoint placement on the request the SDK is handed.
"""

from __future__ import annotations

from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase, override_settings

from apps.ai.framework.models.providers.base import ProviderUnavailableError


def _provider():
    from apps.ai.framework.models.providers.anthropic import AnthropicProvider
    return AnthropicProvider()


@override_settings(ANTHROPIC_API_KEY='test-key')
class AnthropicProviderUpstreamErrorTests(SimpleTestCase):
    """The real provider talks to Anthropic; here we patch the SDK
    client so we can deterministically raise each error class and
    check the wrapper translates it correctly."""

    def _make_provider(self):
        return _provider()

    def test_translates_529_overloaded_to_provider_unavailable(self) -> None:
        from anthropic import APIStatusError

        provider = self._make_provider()
        exc = APIStatusError.__new__(APIStatusError)
        exc.status_code = 529
        exc.message = 'Overloaded'
        exc.response = MagicMock()
        with patch.object(
            provider._client.messages, 'create', side_effect=exc,
        ):
            with self.assertRaises(ProviderUnavailableError) as ctx:
                provider.generate(system='x', messages=[], tools=[])
        self.assertIn('529', str(ctx.exception))

    def test_translates_500_internal_to_provider_unavailable(self) -> None:
        from anthropic import APIStatusError

        provider = self._make_provider()
        exc = APIStatusError.__new__(APIStatusError)
        exc.status_code = 500
        exc.message = 'Internal'
        exc.response = MagicMock()
        with patch.object(
            provider._client.messages, 'create', side_effect=exc,
        ):
            with self.assertRaises(ProviderUnavailableError):
                provider.generate(system='x', messages=[], tools=[])

    def test_translates_timeout_to_provider_unavailable(self) -> None:
        from anthropic import APITimeoutError

        provider = self._make_provider()
        exc = APITimeoutError.__new__(APITimeoutError)
        exc.message = 'timeout'
        with patch.object(
            provider._client.messages, 'create', side_effect=exc,
        ):
            with self.assertRaises(ProviderUnavailableError):
                provider.generate(system='x', messages=[], tools=[])

    def test_translates_connection_error_to_provider_unavailable(self) -> None:
        from anthropic import APIConnectionError

        provider = self._make_provider()
        exc = APIConnectionError.__new__(APIConnectionError)
        exc.message = 'conn'
        with patch.object(
            provider._client.messages, 'create', side_effect=exc,
        ):
            with self.assertRaises(ProviderUnavailableError):
                provider.generate(system='x', messages=[], tools=[])

    def test_passes_through_4xx_unchanged(self) -> None:
        from anthropic import APIStatusError

        provider = self._make_provider()
        exc = APIStatusError.__new__(APIStatusError)
        exc.status_code = 400
        exc.message = 'bad request'
        exc.response = MagicMock()
        with patch.object(
            provider._client.messages, 'create', side_effect=exc,
        ):
            with self.assertRaises(APIStatusError):
                provider.generate(system='x', messages=[], tools=[])


@override_settings(ANTHROPIC_API_KEY='test-key')
class AnthropicHistoryCacheTests(SimpleTestCase):
    """Where the cache breakpoint lands, and when it lands at all."""

    def _sent_messages(self, messages, **kwargs):
        provider = _provider()
        with patch.object(
            provider._client.messages,
            'create',
            return_value=MagicMock(content=[]),
        ) as create:
            provider.generate(
                system='s', messages=messages, tools=[], **kwargs,
            )
        return create.call_args.kwargs['messages']

    def test_should_mark_the_last_block_of_the_last_message(self) -> None:
        sent = self._sent_messages(cache_prefix=True, messages=[
            {'role': 'user', 'content': [{'type': 'text', 'text': 'a'}]},
            {'role': 'assistant', 'content': [
                {'type': 'text', 'text': 'b'},
                {'type': 'text', 'text': 'c'},
            ]},
        ])
        self.assertNotIn('cache_control', sent[0]['content'][0])
        self.assertNotIn('cache_control', sent[1]['content'][0])
        self.assertEqual(
            sent[1]['content'][1]['cache_control'], {'type': 'ephemeral'},
        )

    def test_should_wrap_string_content(self) -> None:
        sent = self._sent_messages(
            [{'role': 'user', 'content': 'hello'}], cache_prefix=True,
        )
        self.assertEqual(sent[0]['content'], [{
            'type': 'text', 'text': 'hello',
            'cache_control': {'type': 'ephemeral'},
        }])

    def test_should_not_mutate_the_callers_messages(self) -> None:
        # The list is reused across retries; markers must not pile up.
        original = [{'role': 'user', 'content': [{'type': 'text', 'text': 'a'}]}]
        self._sent_messages(original, cache_prefix=True)
        self.assertNotIn('cache_control', original[0]['content'][0])

    def test_should_pass_an_empty_history_through(self) -> None:
        self.assertEqual(self._sent_messages([], cache_prefix=True), [])

    def test_should_not_cache_unless_the_caller_opts_in(self) -> None:
        # A cache write on a prefix nobody re-sends costs more than
        # not caching, and most `generate` callers are one-shot.
        sent = self._sent_messages([
            {'role': 'user', 'content': [{'type': 'text', 'text': 'a'}]},
        ])
        self.assertNotIn('cache_control', sent[0]['content'][0])

    def test_should_anchor_a_second_breakpoint_further_back(self) -> None:
        # Anthropic searches back a limited number of blocks from a
        # breakpoint; one tool-loop iteration can exceed that window,
        # leaving the moving tail with nothing to read.
        history = [
            {'role': 'user', 'content': [{'type': 'text', 'text': f'{i}'}]}
            for i in range(6)
        ]
        sent = self._sent_messages(history, cache_prefix=True)
        marked = [
            i for i, m in enumerate(sent)
            if 'cache_control' in m['content'][-1]
        ]
        self.assertEqual(marked, [2, 5])

    def test_should_use_one_breakpoint_when_history_is_short(self) -> None:
        history = [
            {'role': 'user', 'content': [{'type': 'text', 'text': f'{i}'}]}
            for i in range(3)
        ]
        sent = self._sent_messages(history, cache_prefix=True)
        marked = [
            i for i, m in enumerate(sent)
            if 'cache_control' in m['content'][-1]
        ]
        self.assertEqual(marked, [2])

    def test_should_stay_within_anthropics_breakpoint_budget(self) -> None:
        # Four is the hard limit; the system prompt already uses one.
        history = [
            {'role': 'user', 'content': [{'type': 'text', 'text': f'{i}'}]}
            for i in range(40)
        ]
        sent = self._sent_messages(history, cache_prefix=True)
        total = sum(
            1 for m in sent if 'cache_control' in m['content'][-1]
        )
        self.assertLessEqual(total, 3)


@override_settings(ANTHROPIC_API_KEY='test-key')
class AnthropicProviderFilesBetaTests(SimpleTestCase):
    """A request naming an uploaded `file_id` has to go through the
    beta surface carrying the Files beta flag — the plain endpoint
    rejects it. Requests that carry no file reference must NOT be
    dragged onto the beta path for it."""

    IMAGE_FILE = {
        'role': 'user',
        'content': [
            {'type': 'image', 'source': {'type': 'file', 'file_id': 'file_1'}},
        ],
    }
    PLAIN_TEXT = {
        'role': 'user',
        'content': [{'type': 'text', 'text': 'hello'}],
    }

    def test_should_use_the_beta_endpoint_for_a_file_reference(self) -> None:
        provider = _provider()
        with patch.object(provider._client.beta.messages, 'create') as beta, \
                patch.object(provider._client.messages, 'create') as plain:
            provider.generate(
                system='x', messages=[self.IMAGE_FILE], tools=[],
            )
        plain.assert_not_called()
        self.assertEqual(beta.call_args.kwargs['betas'], ['files-api-2025-04-14'])

    def test_should_stay_on_the_plain_endpoint_without_one(self) -> None:
        provider = _provider()
        with patch.object(provider._client.beta.messages, 'create') as beta, \
                patch.object(provider._client.messages, 'create') as plain:
            provider.generate(
                system='x', messages=[self.PLAIN_TEXT], tools=[],
            )
        beta.assert_not_called()
        self.assertNotIn('betas', plain.call_args.kwargs)


@override_settings(ANTHROPIC_API_KEY='test-key')
class AnthropicProviderCountTokensTests(SimpleTestCase):
    def test_should_return_the_counted_input_tokens(self) -> None:
        provider = _provider()
        with patch.object(
            provider._client.messages, 'count_tokens',
            return_value=MagicMock(input_tokens=1234),
        ):
            counted = provider.count_tokens(
                system='x',
                messages=[{'role': 'user', 'content': 'hi'}],
                tools=[],
            )
        self.assertEqual(counted, 1234)

    def test_should_return_none_when_counting_fails(self) -> None:
        """A failed measurement must degrade to 'unknown', never take
        the turn down with it."""
        provider = _provider()
        with patch.object(
            provider._client.messages, 'count_tokens',
            side_effect=RuntimeError('counting is down'),
        ):
            counted = provider.count_tokens(
                system='x',
                messages=[{'role': 'user', 'content': 'hi'}],
                tools=[],
            )
        self.assertIsNone(counted)


@override_settings(ANTHROPIC_API_KEY='test-key')
class AnthropicProviderStreamingTests(SimpleTestCase):
    """A reader watching the reply arrive is handed its prose as it
    comes; the response returned is the finished message either way."""

    def _streaming(self, provider, pieces):
        stream = MagicMock(text_stream=iter(pieces))
        stream.get_final_message.return_value = MagicMock(content=[])
        opened = MagicMock()
        opened.__enter__.return_value = stream
        return patch.object(provider._client.messages, 'stream', return_value=opened)

    def test_should_hand_over_the_prose_as_it_arrives(self) -> None:
        provider = _provider()
        heard: list[str] = []
        with self._streaming(provider, ['Let ', 'me look']):
            provider.generate(system='s', messages=[], tools=[], on_text=heard.append)

        self.assertEqual(heard, ['Let ', 'me look'])

    def test_should_not_stream_when_nobody_is_watching(self) -> None:
        provider = _provider()
        with self._streaming(provider, []) as stream, patch.object(
            provider._client.messages, 'create', return_value=MagicMock(content=[]),
        ) as create:
            provider.generate(system='s', messages=[], tools=[])

        create.assert_called_once()
        stream.assert_not_called()
