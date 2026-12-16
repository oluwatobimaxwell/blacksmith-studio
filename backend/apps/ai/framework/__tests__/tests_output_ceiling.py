"""How much room a response gets, and what happens when it runs out.

A tool loop breaks on `stop_reason != 'tool_use'`, so a response that
was cut off mid-thought is indistinguishable from one that finished
with nothing to say. Sprint planning sat broken on exactly that for
weeks: a reasoning model spent ~3.8k tokens thinking, hit a 2048
ceiling, and never reached the tool call — and every layer above read
it as "the model chose not to plan".
"""

from __future__ import annotations

from unittest.mock import MagicMock

from django.test import SimpleTestCase

from apps.ai.framework.models.base import (
    AIModel,
    ChatProfile,
    ProviderResponse,
    warn_if_truncated,
)
from apps.ai.framework.models.providers.base import DEFAULT_MAX_OUTPUT_TOKENS


def _response(stop_reason: str = 'tool_use') -> ProviderResponse:
    return ProviderResponse(
        content_blocks=[], stop_reason=stop_reason,
        input_tokens=10, output_tokens=2048,
    )


def _model(**profile) -> AIModel:
    return AIModel(
        id='test-model', display_name='Test', vendor='anthropic',
        chat=ChatProfile(context_window=1000, **profile),
    )


class OutputCeilingTests(SimpleTestCase):
    def test_should_give_a_reasoning_model_room_past_its_thinking(self) -> None:
        """2048 is under what one planning turn spends before it names a
        tool, so it can never be the default again."""
        self.assertGreater(ChatProfile(context_window=1).max_output_tokens, 2048)
        self.assertGreater(DEFAULT_MAX_OUTPUT_TOKENS, 2048)

    def test_should_default_to_the_models_own_ceiling(self) -> None:
        model = _model(max_output_tokens=12_345)

        self.assertEqual(model._resolve_max_tokens(None), 12_345)

    def test_should_let_a_caller_ask_for_less(self) -> None:
        """The router wants 256 tokens for a routing decision; a model
        ceiling is a default, not a floor imposed on every caller."""
        model = _model(max_output_tokens=12_345)

        self.assertEqual(model._resolve_max_tokens(256), 256)


class MeteredTurnCeilingTests(SimpleTestCase):
    """The tool loops call the metering wrapper, never
    `AIModel.generate` — so the ceiling has to reach them there or it
    reaches them nowhere. This is the path sprint planning runs on."""

    def _provider_for(self, model: AIModel):
        real = MagicMock()
        real.generate.return_value = _response()
        real.vendor, real.model = 'anthropic', model.id
        return real

    def test_should_carry_the_ceiling_into_the_turn_loop(self) -> None:
        model = _model(max_output_tokens=9_001)
        real = self._provider_for(model)

        with model.metered_turn(provider=real) as provider:
            provider.generate(system='s', messages=[], tools=[])

        self.assertEqual(
            real.generate.call_args.kwargs['max_tokens'], 9_001,
        )

    def test_should_not_override_an_explicit_budget(self) -> None:
        model = _model(max_output_tokens=9_001)
        real = self._provider_for(model)

        with model.metered_turn(provider=real) as provider:
            provider.generate(
                system='s', messages=[], tools=[], max_tokens=256,
            )

        self.assertEqual(real.generate.call_args.kwargs['max_tokens'], 256)


class TruncationIsLoudTests(SimpleTestCase):
    def test_should_say_so_when_a_response_was_cut_off(self) -> None:
        with self.assertLogs(
            'apps.ai.framework.models.base', level='WARNING',
        ) as caught:
            warn_if_truncated(_response('max_tokens'), 'test-model')

        self.assertIn('truncated', caught.output[0])
        self.assertIn('test-model', caught.output[0])

    def test_should_stay_quiet_on_a_normal_stop(self) -> None:
        for reason in ('tool_use', 'end_turn'):
            with self.subTest(stop_reason=reason):
                with self.assertNoLogs(
                    'apps.ai.framework.models.base', level='WARNING',
                ):
                    warn_if_truncated(_response(reason), 'test-model')
