"""Behaviour for the per-response output-token ceiling.

The models allow far more than we set here — Sonnet 4.6 and Opus 4.7
top out at 128K output tokens, Haiku 4.5 at 64K. What actually bounds
us is the transport: every provider generates without streaming, and
the Anthropic SDK refuses a non-streaming request whose `max_tokens`
it thinks could run past ten minutes. That refusal is a client-side
`ValueError` raised before any HTTP call, so a budget set from the
model's own documented limit would not degrade — it would break every
turn in the product at once.

These tests exist so that failure is caught here rather than in
production by someone who read the model docs and reasonably concluded
128K was available.
"""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.ai.framework.canvas import MAX_HTML_CHARS
from apps.ai.framework.models.base import NON_STREAMING_MAX_TOKENS_CEILING
from apps.ai.framework.models.catalog import (
    CLAUDE_HAIKU_45,
    CLAUDE_OPUS_47,
    CLAUDE_SONNET_46,
    DEEPSEEK_FLASH,
    DEEPSEEK_V4_PRO,
    GPT_4O,
)

CHAT_MODELS = (
    CLAUDE_SONNET_46,
    CLAUDE_OPUS_47,
    CLAUDE_HAIKU_45,
    DEEPSEEK_FLASH,
    DEEPSEEK_V4_PRO,
    GPT_4O,
)

#: Characters per token, roughly, for the HTML a canvas is made of.
CHARS_PER_TOKEN = 4


class OutputTokenCeilingTests(SimpleTestCase):
    def _budgets(self):
        """Every chat budget in the catalog, as (model id, max tokens)."""
        return [
            (model.id, model.chat.max_output_tokens)
            for model in CHAT_MODELS
            if model.chat is not None
        ]

    def test_should_leave_margin_below_the_non_streaming_ceiling(self) -> None:
        """A model configured above the ceiling cannot make a single
        request. The SDK's guard is also a cliff rather than a slope, so
        sitting just under it would break outright the first time that
        heuristic tightened — keep real headroom."""
        for model_id, budget in self._budgets():
            with self.subTest(model=model_id):
                self.assertLessEqual(
                    budget, NON_STREAMING_MAX_TOKENS_CEILING * 0.85,
                )

    def test_should_match_the_sdk_guard_the_providers_actually_hit(
        self,
    ) -> None:
        """Pins our constant to the SDK's own arithmetic rather than a
        remembered number. The guard lives in a private method, so if a
        version bump moves it, this fails here instead of turning every
        turn in the product into a `ValueError`.

        Checked with no explicit `timeout`, because that is how the
        providers call it — passing one skips the guard entirely and
        makes a much higher ceiling look reachable when it isn't.
        """
        from anthropic._base_client import BaseClient

        calc = BaseClient._calculate_nonstreaming_timeout
        calc(None, NON_STREAMING_MAX_TOKENS_CEILING, None)  # must not raise
        with self.assertRaises(ValueError):
            calc(None, NON_STREAMING_MAX_TOKENS_CEILING + 1, None)

    def test_should_leave_room_for_a_reply_beside_the_canvas(self) -> None:
        """The whole point of the budget: a canvas at the size the tool
        advertises has to fit inside one turn, or the model is being
        promised something it cannot deliver — and with room to spare,
        since a turn that spends its entire budget on the document has
        nothing left to say about it, and on a reasoning model the
        thinking block is drawn from the same budget first."""
        canvas_tokens = MAX_HTML_CHARS / CHARS_PER_TOKEN
        for model_id, budget in self._budgets():
            with self.subTest(model=model_id):
                self.assertGreaterEqual(budget - canvas_tokens, canvas_tokens)

    def test_should_raise_the_budget_above_the_old_default(self) -> None:
        """Guards the regression this change exists to fix: at 8192 a
        rich canvas truncated mid-document."""
        for model_id, budget in self._budgets():
            with self.subTest(model=model_id):
                self.assertGreater(budget, 8192)
