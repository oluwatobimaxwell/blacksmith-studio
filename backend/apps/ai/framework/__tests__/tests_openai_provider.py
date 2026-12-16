"""Unit tests for the OpenAI provider's Anthropic↔OpenAI conversions.

The translation logic in `providers.openai` is the only place where
the runner's Anthropic-shaped data structures collide with OpenAI's
chat-completions schema. We test those conversions in isolation —
no network, no real client — by exercising the module-level helpers
and the `_to_provider_response` adapter directly.
"""

from __future__ import annotations

import json
from types import SimpleNamespace
from typing import Any

from django.test import SimpleTestCase

from apps.ai.framework.models.providers.openai import (
    _to_provider_response,
    _translate_messages,
    _translate_tool_spec,
)


class TranslateMessagesTests(SimpleTestCase):
    def test_should_pass_through_plain_user_text(self) -> None:
        out = _translate_messages(
            [{'role': 'user', 'content': [{'type': 'text', 'text': 'hi'}]}],
        )
        self.assertEqual(out, [{'role': 'user', 'content': 'hi'}])

    def test_should_join_multiple_user_text_blocks(self) -> None:
        out = _translate_messages(
            [
                {
                    'role': 'user',
                    'content': [
                        {'type': 'text', 'text': 'one'},
                        {'type': 'text', 'text': 'two'},
                    ],
                }
            ],
        )
        self.assertEqual(out, [{'role': 'user', 'content': 'one\ntwo'}])

    def test_should_render_assistant_text_only(self) -> None:
        out = _translate_messages(
            [
                {
                    'role': 'assistant',
                    'content': [{'type': 'text', 'text': 'hello'}],
                }
            ],
        )
        self.assertEqual(
            out,
            [{'role': 'assistant', 'content': 'hello'}],
        )

    def test_should_render_assistant_tool_use(self) -> None:
        out = _translate_messages(
            [
                {
                    'role': 'assistant',
                    'content': [
                        {'type': 'text', 'text': 'searching'},
                        {
                            'type': 'tool_use',
                            'id': 'tu_1',
                            'name': 'search',
                            'input': {'q': 'pickles'},
                        },
                    ],
                }
            ],
        )
        self.assertEqual(len(out), 1)
        msg = out[0]
        self.assertEqual(msg['role'], 'assistant')
        self.assertEqual(msg['content'], 'searching')
        self.assertEqual(len(msg['tool_calls']), 1)
        call = msg['tool_calls'][0]
        self.assertEqual(call['id'], 'tu_1')
        self.assertEqual(call['type'], 'function')
        self.assertEqual(call['function']['name'], 'search')
        self.assertEqual(
            json.loads(call['function']['arguments']), {'q': 'pickles'},
        )

    def test_should_null_assistant_content_when_only_tool_calls(self) -> None:
        out = _translate_messages(
            [
                {
                    'role': 'assistant',
                    'content': [
                        {
                            'type': 'tool_use',
                            'id': 'tu_1',
                            'name': 'noop',
                            'input': {},
                        },
                    ],
                }
            ],
        )
        self.assertIsNone(out[0]['content'])

    def test_should_fan_out_tool_results_into_separate_messages(self) -> None:
        out = _translate_messages(
            [
                {
                    'role': 'user',
                    'content': [
                        {
                            'type': 'tool_result',
                            'tool_use_id': 'tu_1',
                            'content': 'first',
                        },
                        {
                            'type': 'tool_result',
                            'tool_use_id': 'tu_2',
                            'content': 'second',
                        },
                    ],
                }
            ],
        )
        self.assertEqual(
            out,
            [
                {'role': 'tool', 'tool_call_id': 'tu_1', 'content': 'first'},
                {'role': 'tool', 'tool_call_id': 'tu_2', 'content': 'second'},
            ],
        )

    def test_should_stringify_non_string_tool_result_content(self) -> None:
        out = _translate_messages(
            [
                {
                    'role': 'user',
                    'content': [
                        {
                            'type': 'tool_result',
                            'tool_use_id': 'tu_1',
                            'content': {'ok': True, 'rows': 3},
                        },
                    ],
                }
            ],
        )
        self.assertEqual(out[0]['role'], 'tool')
        self.assertEqual(
            json.loads(out[0]['content']), {'ok': True, 'rows': 3},
        )


class TranslateToolSpecTests(SimpleTestCase):
    def test_should_wrap_in_function_envelope(self) -> None:
        out = _translate_tool_spec(
            {
                'name': 'lookup',
                'description': 'find something',
                'input_schema': {
                    'type': 'object',
                    'properties': {'q': {'type': 'string'}},
                    'required': ['q'],
                },
            },
        )
        self.assertEqual(out['type'], 'function')
        self.assertEqual(out['function']['name'], 'lookup')
        self.assertEqual(out['function']['description'], 'find something')
        self.assertEqual(
            out['function']['parameters']['properties'],
            {'q': {'type': 'string'}},
        )

    def test_should_default_parameters_to_empty_object(self) -> None:
        out = _translate_tool_spec({'name': 'pingless'})
        self.assertEqual(
            out['function']['parameters'], {'type': 'object'},
        )


class ToProviderResponseTests(SimpleTestCase):
    def test_should_map_text_response(self) -> None:
        fake = _fake_response(content='hi there')
        out = _to_provider_response(fake)
        self.assertEqual(
            out.content_blocks,
            [{'type': 'text', 'text': 'hi there'}],
        )
        self.assertEqual(out.stop_reason, 'end_turn')
        self.assertEqual(out.input_tokens, 12)
        self.assertEqual(out.output_tokens, 34)

    def test_should_map_tool_calls_to_tool_use_blocks(self) -> None:
        fake = _fake_response(
            content=None,
            finish_reason='tool_calls',
            tool_calls=[
                _fake_tool_call('tu_1', 'search', '{"q": "pickles"}'),
            ],
        )
        out = _to_provider_response(fake)
        self.assertEqual(out.stop_reason, 'tool_use')
        self.assertEqual(
            out.content_blocks,
            [
                {
                    'type': 'tool_use',
                    'id': 'tu_1',
                    'name': 'search',
                    'input': {'q': 'pickles'},
                },
            ],
        )

    def test_should_preserve_text_alongside_tool_calls(self) -> None:
        fake = _fake_response(
            content='thinking',
            finish_reason='tool_calls',
            tool_calls=[_fake_tool_call('tu_1', 'noop', '{}')],
        )
        out = _to_provider_response(fake)
        self.assertEqual(
            [b['type'] for b in out.content_blocks],
            ['text', 'tool_use'],
        )

    def test_should_map_length_to_max_tokens(self) -> None:
        fake = _fake_response(content='cut', finish_reason='length')
        self.assertEqual(_to_provider_response(fake).stop_reason, 'max_tokens')

    def test_should_default_unknown_finish_reason_to_end_turn(self) -> None:
        fake = _fake_response(content='', finish_reason='novel')
        self.assertEqual(_to_provider_response(fake).stop_reason, 'end_turn')

    def test_should_swallow_malformed_tool_arguments(self) -> None:
        fake = _fake_response(
            content=None,
            finish_reason='tool_calls',
            tool_calls=[
                _fake_tool_call('tu_1', 'search', '{"q": "pic'),  # truncated
            ],
        )
        out = _to_provider_response(fake)
        self.assertEqual(out.content_blocks[0]['input'], {})


# ── test helpers ────────────────────────────────────────────────────


def _fake_response(
    *,
    content: str | None = '',
    finish_reason: str = 'stop',
    tool_calls: list[Any] | None = None,
) -> SimpleNamespace:
    message = SimpleNamespace(content=content, tool_calls=tool_calls)
    choice = SimpleNamespace(message=message, finish_reason=finish_reason)
    usage = SimpleNamespace(prompt_tokens=12, completion_tokens=34)
    return SimpleNamespace(choices=[choice], usage=usage)


def _fake_tool_call(id_: str, name: str, arguments: str) -> SimpleNamespace:
    return SimpleNamespace(
        id=id_,
        function=SimpleNamespace(name=name, arguments=arguments),
    )
