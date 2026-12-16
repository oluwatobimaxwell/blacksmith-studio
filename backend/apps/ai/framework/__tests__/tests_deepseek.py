"""DeepSeek provider registration. Per-tier routing is covered in
`tests_agent_model`; charging math in `tests_ai_model_meter`."""

from __future__ import annotations

from django.test import TestCase

from apps.ai.framework.models.providers import (
    DeepSeekProvider,
    UnknownVendor,
    get_llm_provider_class,
)
from apps.ai.framework.models.providers.deepseek import _compat_tool_choice


class DeepSeekProviderRegistrationTests(TestCase):
    def test_vendor_is_registered(self) -> None:
        self.assertIs(get_llm_provider_class('deepseek'), DeepSeekProvider)

    def test_provider_subclasses_anthropic_translation(self) -> None:
        # DeepSeek serves an Anthropic-compatible Messages endpoint, so
        # we reuse AnthropicProvider's message/tool translation wholesale.
        from apps.ai.framework.models.providers.anthropic import AnthropicProvider
        self.assertTrue(issubclass(DeepSeekProvider, AnthropicProvider))

    def test_unknown_vendor_still_raises(self) -> None:
        with self.assertRaises(UnknownVendor):
            get_llm_provider_class('does-not-exist')


class CompatToolChoiceTests(TestCase):
    """DeepSeek V4 always reasons in chain-of-thought (their "thinking
    mode"), which rejects name-pinned tool_choice. The provider
    downgrades to `{type:'any'}` so callers still get "force a tool"
    semantics."""

    def test_named_tool_downgrades_to_any(self) -> None:
        result = _compat_tool_choice({'type': 'tool', 'name': 'PlanSprint'})
        self.assertEqual(result, {'type': 'any'})

    def test_auto_passes_through(self) -> None:
        self.assertEqual(
            _compat_tool_choice({'type': 'auto'}), {'type': 'auto'},
        )

    def test_any_passes_through(self) -> None:
        self.assertEqual(
            _compat_tool_choice({'type': 'any'}), {'type': 'any'},
        )

    def test_none_passes_through(self) -> None:
        self.assertIsNone(_compat_tool_choice(None))


class DeepSeekPlatformSurfaceTests(TestCase):
    """DeepSeek serves the Messages endpoint and its Files API, but not
    `count_tokens`, which would be a request to a route that isn't there."""

    def test_should_upload_attachments_to_its_own_files_api(self) -> None:
        from django.test import override_settings

        from apps.ai.framework.models.providers import DeepSeekFileStore

        with override_settings(DEEPSEEK_API_KEY='test-key'):
            self.assertIsInstance(DeepSeekProvider().file_store(), DeepSeekFileStore)

    def test_should_not_count_tokens(self) -> None:
        self.assertFalse(DeepSeekProvider.token_counting_enabled)

    def test_should_report_no_count_rather_than_calling_upstream(self) -> None:
        from unittest.mock import MagicMock, patch

        from django.test import override_settings

        with override_settings(DEEPSEEK_API_KEY='test-key'):
            provider = DeepSeekProvider()
        with patch.object(
            provider._client.messages, 'count_tokens',
        ) as counted:
            result = provider.count_tokens(
                system='x',
                messages=[{'role': 'user', 'content': 'hi'}],
                tools=[],
            )
        self.assertIsNone(result)
        counted.assert_not_called()

    def test_should_send_a_file_block_through_the_files_beta(self) -> None:
        """A `file_id` from DeepSeek's Files API only resolves under its
        beta header, as on Anthropic."""
        from unittest.mock import patch

        from django.test import override_settings

        with override_settings(DEEPSEEK_API_KEY='test-key'):
            provider = DeepSeekProvider()
        messages = [{
            'role': 'user',
            'content': [
                {'type': 'image',
                 'source': {'type': 'file', 'file_id': 'file_1'}},
            ],
        }]
        with patch.object(provider._client.beta.messages, 'create') as beta, \
                patch.object(provider._client.messages, 'create') as plain:
            provider.generate(system='x', messages=messages, tools=[])
        plain.assert_not_called()
        self.assertEqual(beta.call_args.kwargs['betas'], ['files-api-2025-04-14'])


class DeepSeekReasoningTests(TestCase):
    """V4 reasons unless told not to; a turn that does not need it asks
    the endpoint to answer straight away."""

    def test_should_ask_for_no_reasoning_when_the_turn_needs_none(self) -> None:
        self.assertEqual(
            DeepSeekProvider._reasoning_request(None, False), {'thinking': {'type': 'disabled'}},
        )

    def test_should_leave_reasoning_to_the_model_otherwise(self) -> None:
        self.assertEqual(DeepSeekProvider._reasoning_request(None, True), {})


_MARKUP = (
    'Let me look.\n'
    '<｜DSML｜function_calls>\n'
    '<｜DSML｜invoke name="grep_files">\n'
    '<｜DSML｜parameter name="path" string="true">relay/app/config.py</｜DSML｜parameter>\n'
    '<｜DSML｜parameter name="pattern" string="true">recording</｜DSML｜parameter>\n'
    '</｜DSML｜invoke>\n'
    '<｜DSML｜invoke name="read_file">\n'
    '<｜DSML｜parameter name="limit" string="false">40</｜DSML｜parameter>\n'
    '</｜DSML｜invoke>\n'
    '</｜DSML｜function_calls>'
)


def _response(text: str, stop_reason: str = 'end_turn'):
    from apps.ai.framework.models.providers.base import ProviderResponse
    return ProviderResponse(
        content_blocks=[{'type': 'text', 'text': text}],
        stop_reason=stop_reason,
        input_tokens=1,
        output_tokens=1,
    )


class DeepSeekToolMarkupTests(TestCase):
    """DeepSeek sometimes writes its tool calls into the text as its own
    markup; they are read back into `tool_use` blocks so they run and
    the chat never shows them."""

    def test_should_turn_the_markup_into_the_calls_it_names(self) -> None:
        from apps.ai.framework.models.providers.deepseek_tool_markup import DeepSeekToolMarkup

        response = DeepSeekToolMarkup().recover(_response(_MARKUP))

        text, grep, read = response.content_blocks
        self.assertEqual(text, {'type': 'text', 'text': 'Let me look.'})
        self.assertEqual(grep['type'], 'tool_use')
        self.assertEqual(grep['name'], 'grep_files')
        self.assertEqual(grep['input'], {'path': 'relay/app/config.py', 'pattern': 'recording'})
        self.assertEqual(read['input'], {'limit': 40})
        self.assertNotEqual(grep['id'], read['id'])
        self.assertEqual(response.stop_reason, 'tool_use')

    def test_should_leave_a_response_without_markup_alone(self) -> None:
        from apps.ai.framework.models.providers.deepseek_tool_markup import DeepSeekToolMarkup

        response = _response('All done.')

        self.assertIs(DeepSeekToolMarkup().recover(response), response)

    def test_should_keep_a_cut_off_turn_marked_as_cut_off(self) -> None:
        from apps.ai.framework.models.providers.deepseek_tool_markup import DeepSeekToolMarkup

        cut = _MARKUP.split('<｜DSML｜invoke name="read_file">')[0]
        response = DeepSeekToolMarkup().recover(_response(cut, stop_reason='max_tokens'))

        self.assertEqual(response.stop_reason, 'max_tokens')
        self.assertNotIn('DSML', str([b.get('text') for b in response.content_blocks]))


class DeepSeekTextStreamTests(TestCase):
    def _streamed(self, chunks: list[str]) -> str:
        from apps.ai.framework.models.providers.deepseek_text_stream import DeepSeekTextStream

        seen: list[str] = []
        stream = DeepSeekTextStream(seen.append)
        for chunk in chunks:
            stream.write(chunk)
        stream.flush()
        return ''.join(seen)

    def test_should_stop_showing_text_once_the_markup_starts(self) -> None:
        chunks = [_MARKUP[i:i + 3] for i in range(0, len(_MARKUP), 3)]

        self.assertEqual(self._streamed(chunks), 'Let me look.\n')

    def test_should_pass_plain_text_through_whole(self) -> None:
        self.assertEqual(self._streamed(['if a <', ' b then', ' stop']), 'if a < b then stop')
