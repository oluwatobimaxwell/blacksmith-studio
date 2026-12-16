"""What one turn is allowed to spend, derived from the model instead of
assumed.

A flat cap can only ever be wrong in one of two directions: too low for
a model with a 1M window (most of it left unused), too high for one
with 128K (a 400 instead of a refusal we control). So the window comes
from the catalog, and everything that is not the conversation —  the
system prompt, the tool specs, room for the reply — is measured and
taken off the top. What is left is what the messages may occupy.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.ai.framework.runner.token_estimate import TokenEstimator

if TYPE_CHECKING:
    from apps.ai.framework.models.base import AIModel

#: Fallback window for a model with no chat profile — the smallest
#: any chat model in the catalog carries (GPT-4o). A missing profile
#: has to err toward refusing early; guessing higher than the real
#: endpoint is a 400 we never see coming.
DEFAULT_CONTEXT_WINDOW = 128_000
DEFAULT_MAX_OUTPUT = 16_000

#: Held back from the window on top of the reply, as a share of the
#: window rather than a flat number.
#:
#: What it covers is the gap between what we estimate locally and what
#: the provider counts, and that gap grows with the content: a
#: chars-per-token rule is a ratio, so its error is a percentage, not
#: a constant. A flat margin therefore protects a small window well
#: and a large one barely — 8k is 6% of 128K but 0.8% of 1M, which is
#: least protection exactly where there is most content to be wrong
#: about.
SAFETY_MARGIN_RATIO = 0.05

#: Floor for the above, so a small window still keeps usable slack.
MIN_SAFETY_MARGIN_TOKENS = 8_000


class ContextBudget:
    """The input side of one model's context window, split into what
    the request must reserve and what the conversation may use."""

    def __init__(self, model: 'AIModel | None') -> None:
        chat = getattr(model, 'chat', None)
        self._window = getattr(chat, 'context_window', None) or (
            DEFAULT_CONTEXT_WINDOW
        )
        self._output = getattr(chat, 'max_output_tokens', None) or (
            DEFAULT_MAX_OUTPUT
        )

    @property
    def safety_margin(self) -> int:
        return max(
            MIN_SAFETY_MARGIN_TOKENS,
            int(self._window * SAFETY_MARGIN_RATIO),
        )

    @property
    def input_ceiling(self) -> int:
        """Everything the request may send, reply headroom excluded."""
        return max(0, self._window - self._output - self.safety_margin)

    @staticmethod
    def overhead_for(
        *,
        system: str = '',
        tools: list[dict[str, Any]] | None = None,
    ) -> int:
        """What the request costs before a single message is added.
        Both are rebuilt per turn and can grow — a longer persona,
        another tool — so they are measured rather than budgeted for
        once."""
        return TokenEstimator.for_request(system=system, tools=tools)

    def for_messages(self, *, overhead: int = 0) -> int:
        """What the conversation may occupy once everything that isn't
        the conversation is paid for.

        Takes the overhead already measured rather than measuring it
        again: the caller needs the same figure to compare a
        whole-request token count against a messages-only budget, and
        two estimates of one quantity is one too many."""
        return max(0, self.input_ceiling - overhead)
