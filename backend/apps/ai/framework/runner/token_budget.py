"""`TokenBudgetGuard` — the per-turn window cap and the runaway guard
for an `AgentRun`. Raised faults map to 413 at the view layer.

Since `HistoryCompactor` landed this is a backstop rather than the
primary defence: a long conversation is folded to fit the model's
window before it reaches here, and the guard only refuses a turn that
compaction could not rescue — a single message too large to fold away,
or a system prompt and tool set that fill the window on their own.

The runaway guard is a rate, not a lifetime. It used to be a ceiling
on everything the run had ever consumed, on the theory that a healthy
channel never gets near it. It does: every turn replays the whole
(folded) history as input, so a thread that has simply been used for
long enough crosses any lifetime number, and once it has, nothing
brings it back — not a retry, not a fold, since neither lowers a total.
Measured over the last hour instead, a stuck loop still trips it
within minutes, a conversation driven by a person never does, and a
thread that did trip is usable again as soon as the hour moves on.

The ceiling is passed in per turn by the runner, derived from the
model's own window (`ContextBudget`). `DEFAULT_MAX_TURN_INPUT_TOKENS`
remains the fallback for a caller that doesn't know its model."""

from __future__ import annotations

from datetime import timedelta
from typing import TYPE_CHECKING, Any

from django.db.models import F, Sum
from django.utils import timezone

from apps.ai.framework.runner.recorded_usage import RecordedUsage
from utils.refusal import Refusal

if TYPE_CHECKING:
    from apps.ai.models import AgentRun, Conversation
    from apps.ai.framework.models.base import AIModel
    from apps.ai.framework.models.providers.base import LLMProvider


class TokenBudgetExceeded(Refusal):
    """Raised when a turn would push the agent past its per-turn or
    lifetime token ceiling. Mapped to a 413 by the message view."""


class TokenBudgetGuard:
    #: Ceiling used when the caller cannot say which model is about to
    #: read the request. A fallback, not a policy: every production
    #: path names its model and gets that model's own window. Kept at
    #: the old flat value so a bare `enforce()` behaves as it always
    #: did.
    DEFAULT_MAX_TURN_INPUT_TOKENS: int = 200_000

    #: Room held back for the reply on top of the model's own
    #: `max_output_tokens`. A context window covers the request and the
    #: response together, so the input ceiling is the window minus what
    #: the model is allowed to write — and minus this, because our
    #: count is an estimate and the provider's is the one that decides.
    RESPONSE_HEADROOM_TOKENS: int = 8_000

    #: Floor, so a model declaring an implausibly small window cannot
    #: produce a ceiling of zero and refuse every turn including the
    #: first.
    MIN_TURN_INPUT_TOKENS: int = 8_000

    #: The runaway guard: how much one `AgentRun` may consume in
    #: `RUNAWAY_WINDOW` before a turn is refused. Every token the
    #: provider processed counts — fresh, cached and written — because
    #: a loop replays its prefix each pass and that is the load it
    #: puts on the world. Sized so a person cannot reach it: at the
    #: largest request a model allows it is two requests a minute,
    #: sustained for the whole hour, with no one waiting for a reply
    #: in between. `MAX_TOOL_LOOPS` catches a loop inside one turn;
    #: this catches one across turns.
    MAX_RUN_TOKENS_PER_WINDOW: int = 8_000_000
    RUNAWAY_WINDOW: timedelta = timedelta(hours=1)

    #: Fraction of the per-turn ceiling the previous turn has to reach
    #: before we spend a `count_tokens` call. Below it the answer isn't
    #: in doubt — history grows by one turn at a time, so a run sitting
    #: at half the ceiling cannot cross it in a single step.
    MEASURE_ABOVE_RATIO: float = 0.7

    def __init__(
        self,
        run: 'AgentRun',
        conversation: 'Conversation',
        *,
        recorded: 'RecordedUsage | None' = None,
    ) -> None:
        self._run = run
        self._conversation = conversation
        # Shared with the compactor when the runner builds both, so a
        # fold that invalidates the reading invalidates it for the
        # guard too.
        self._recorded = recorded or RecordedUsage(conversation)
        self._measured = False

    def enforce(
        self,
        *,
        model: 'AIModel | None' = None,
        provider: 'LLMProvider | None' = None,
        system: str = '',
        messages: list[dict[str, Any]] | None = None,
        tools: list[dict[str, Any]] | None = None,
        ceiling: int | None = None,
    ) -> None:
        """Refuse the turn if it would breach either ceiling.

        Pass the model that is about to read this and the ceiling is
        that model's own context window. Without it the guard falls
        back to `DEFAULT_MAX_TURN_INPUT_TOKENS`, which is a number
        rather than an answer — a flat cap refuses turns a 1M-window
        model would have taken, and waves through turns a 128k one
        cannot. `ceiling` overrides both, for the runner, which has
        already worked the number out to decide what to fold.

        Pass the request we're about to send and the guard measures it
        for real. Called bare, it falls back to the previous turn's
        recorded usage — good enough for a rough ceiling, but it can
        only ever over-estimate, so prefer the measured form."""
        self._enforce_runaway()
        # `is not None`, not `or`: a computed ceiling of 0 is a real
        # answer (a model whose reply headroom eats its whole window),
        # and must not silently become the default.
        if ceiling is None:
            ceiling = self.turn_ceiling(model)
        recorded = self._recorded.last_input_tokens()
        if recorded < ceiling * self.MEASURE_ABOVE_RATIO:
            return
        # Measuring costs a round trip that re-uploads the whole
        # history, so do it at most once per turn. After the first
        # provider call `recorded` is no longer an extrapolation — it
        # is the input-token count that call actually reported, which
        # is what we'd be paying to ask for again.
        measured = None
        if not self._measured:
            measured = self._measure(provider, system, messages, tools)
            self._measured = True
        actual = recorded if measured is None else measured
        if actual < ceiling:
            return
        raise TokenBudgetExceeded(
            f'This turn would send {actual:,} input tokens, past the '
            f'{ceiling:,} this model can read in one go. Trim '
            f'attachments or start a fresh channel to keep going.',
        )

    @classmethod
    def turn_ceiling(cls, model: 'AIModel | None') -> int:
        """The most input this model can be sent in one request.

        Its context window less the largest reply it may write, since
        the window has to hold both. Public because the number is worth
        showing a caller before they spend a turn finding it out.

        Delegates to `ContextBudget`, which is where that split is
        already made for the compactor. Two spellings of it is how the
        guard and the fold end up disagreeing about what fits.
        """
        from apps.ai.framework.runner.context_budget import ContextBudget

        if getattr(model, 'chat', None) is None:
            return cls.DEFAULT_MAX_TURN_INPUT_TOKENS
        return max(
            ContextBudget(model).input_ceiling, cls.MIN_TURN_INPUT_TOKENS,
        )

    def _enforce_runaway(self) -> None:
        """Purely a backstop. `MAX_TOOL_LOOPS` catches a stuck loop
        inside one turn; this only trips when a run has been on fire
        across turns — and clears on its own once the hour moves on."""
        consumed = self.consumed_in_window()
        if consumed >= self.MAX_RUN_TOKENS_PER_WINDOW:
            raise TokenBudgetExceeded(
                f'This thread has used {consumed:,} tokens in the last '
                'hour, which reads as a loop rather than a conversation. '
                'Give it a few minutes and try again.',
            )

    def consumed_in_window(self) -> int:
        """Every token the provider processed for this run inside
        `RUNAWAY_WINDOW`, read from the usage rows the settlements
        write. The run's own lifetime rollups are left alone: they are
        what the admin shows, not what decides a turn."""
        from apps.ai.models import LLMUsage

        since = timezone.now() - self.RUNAWAY_WINDOW
        totals = LLMUsage.objects.filter(
            agent_run=self._run, created_at__gte=since,
        ).aggregate(
            total=Sum(
                F('input_tokens')
                + F('output_tokens')
                + F('cached_input_tokens')
                + F('cache_creation_input_tokens'),
            ),
        )
        return int(totals['total'] or 0)

    @staticmethod
    def _measure(
        provider: 'LLMProvider | None',
        system: str,
        messages: list[dict[str, Any]] | None,
        tools: list[dict[str, Any]] | None,
    ) -> int | None:
        if provider is None or messages is None:
            return None
        return provider.count_tokens(
            system=system, messages=messages, tools=tools or [],
        )
