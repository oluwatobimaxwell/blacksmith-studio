"""The configured `ReasoningDecider`, and the quick-model one reading its answer."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase, override_settings

from apps.ai.services.reasoning_decider.llm_reasoning_decider import LLMReasoningDecider
from apps.ai.services.reasoning_decider.registry import reasoning_decider
from apps.ai.services.reasoning_decider.rules_only_decider import RulesOnlyDecider


def _answering(text: str):
    provider = mock.Mock()
    provider.fast_fail.return_value = provider
    provider.generate.return_value = mock.Mock(content_blocks=[{'type': 'text', 'text': text}])
    model = mock.Mock()
    model.provider.return_value = provider
    return mock.patch('apps.ai.services.agent_router.provider.default_router_model', return_value=model), provider


class RegistryTests(SimpleTestCase):
    @override_settings(REASONING_DECIDER='llm')
    def test_should_use_the_quick_model_by_default(self) -> None:
        self.assertIsInstance(reasoning_decider(), LLMReasoningDecider)

    @override_settings(REASONING_DECIDER='off')
    def test_should_leave_it_to_the_rules_when_switched_off(self) -> None:
        self.assertIsInstance(reasoning_decider(), RulesOnlyDecider)

    @override_settings(REASONING_DECIDER='typo')
    def test_should_fall_back_to_the_quick_model_on_an_unknown_name(self) -> None:
        self.assertIsInstance(reasoning_decider(), LLMReasoningDecider)


class LLMReasoningDeciderTests(SimpleTestCase):
    def test_should_read_think_and_quick(self) -> None:
        for answer, verdict in (('THINK', True), ('quick.', False)):
            patch, _ = _answering(answer)
            with self.subTest(answer=answer), patch:
                self.assertIs(LLMReasoningDecider().should_reason('hello?'), verdict)

    def test_should_ask_without_reasoning_and_give_up_quickly(self) -> None:
        patch, provider = _answering('THINK')
        with patch:
            LLMReasoningDecider().should_reason('hello?')
        provider.fast_fail.assert_called_once()
        self.assertIs(provider.generate.call_args.kwargs['reasoning'], False)

    def test_should_find_the_word_after_blocks_it_does_not_show(self) -> None:
        patch, provider = _answering('THINK')
        provider.generate.return_value = mock.Mock(content_blocks=[{'type': 'thinking'}, {'type': 'text', 'text': 'THINK'}])
        with patch:
            self.assertIs(LLMReasoningDecider().should_reason('hello?'), True)

    def test_should_not_say_when_the_answer_is_neither(self) -> None:
        patch, _ = _answering('Maybe')
        with patch:
            self.assertIsNone(LLMReasoningDecider().should_reason('hello?'))

    def test_should_not_say_when_the_call_fails(self) -> None:
        patch, provider = _answering('THINK')
        provider.generate.side_effect = TimeoutError
        with patch:
            self.assertIsNone(LLMReasoningDecider().should_reason('hello?'))
