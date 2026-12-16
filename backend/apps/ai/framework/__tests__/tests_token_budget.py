"""Tests for `TokenBudgetGuard`.

Two checks. A per-turn ceiling read off the model about to receive
the request, checked against what the last turn actually cost; and a
runaway guard measured as a rate over the last hour. The guard used to
be a lifetime ceiling — first 100k, then 5M — and each number killed a
healthy long-lived thread once it had simply been used for long enough,
with no way back. These tests lock down that a run's lifetime no longer
matters, only its last hour.
"""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.ai.framework.runner import TokenBudgetExceeded, TokenBudgetGuard
from apps.ai.models import (
    AgentRun,
    LLMUsage,
    LLMUsageKind,
    Conversation,
    ConversationKind,
    Message,
    MessageRole,
)
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser


def _build_guard(*, total_tokens: int = 0) -> TokenBudgetGuard:
    user = CustomUser.objects.create_user(
        email=f'budget-{total_tokens}@example.com',
        password='x', first_name='B',
    )
    project = Project.objects.create(
        user=user, name='Budget', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )
    convo = Conversation.objects.create(
        kind=ConversationKind.CHANNEL, project=project, topic='Long',
    )
    run = AgentRun.objects.create(
        conversation=convo, agent_slug='naledi',
        total_input_tokens=total_tokens, total_output_tokens=0,
    )
    return TokenBudgetGuard(run, convo)


def _seed_assistant_message(
    guard: TokenBudgetGuard, *, input_tokens: int,
) -> None:
    """One completed agent turn, as both halves of the record.

    The guard reads its "what did the last turn cost" figure from
    `LLMUsage`, not from `Message.input_tokens`: that column excludes
    Anthropic cache reads, so on a long cached thread it reports a few
    hundred tokens for a request of nearly a million. Seeding the
    message alone would leave the guard blind, which is exactly the
    bug the `LLMUsage` source exists to fix."""
    Message.objects.create(
        conversation=guard._conversation,
        role=MessageRole.ASSISTANT,
        content_blocks=[{'type': 'text', 'text': 'ok'}],
        produced_by_run=guard._run,
        input_tokens=input_tokens,
        output_tokens=10,
    )
    LLMUsage.objects.create(
        conversation=guard._conversation,
        kind=LLMUsageKind.AGENT_TURN,
        provider='stub',
        model='stub',
        input_tokens=input_tokens,
        output_tokens=10,
    )


#: The most one seeded provider call carries. A real request never
#: exceeds the window, and the per-turn check reads the newest row as
#: "what the last turn cost" — one giant row would trip that check
#: before the runaway guard is ever consulted.
BURN_ROW_TOKENS = 100_000


def _burn(
    guard: TokenBudgetGuard,
    tokens: int,
    *,
    ago: timedelta = timedelta(0),
    run: 'AgentRun | None' = None,
) -> None:
    """`tokens` of provider calls this run made, `ago` before now, in
    window-sized rows, each spread across the token columns the way a
    cached thread's are — most of a request is cache reads, and a rate
    that ignored them would miss the load."""
    remaining = tokens
    while remaining > 0:
        size = min(BURN_ROW_TOKENS, remaining)
        remaining -= size
        row = LLMUsage.objects.create(
            conversation=guard._conversation,
            agent_run=run or guard._run,
            kind=LLMUsageKind.AGENT_TURN,
            provider='stub',
            model='stub',
            input_tokens=size // 4,
            cached_input_tokens=size // 2,
            cache_creation_input_tokens=size // 8,
            output_tokens=size - (size // 4 + size // 2 + size // 8),
        )
        if ago:
            LLMUsage.objects.filter(pk=row.pk).update(
                created_at=timezone.now() - ago,
            )


class TokenBudgetGuardTests(TestCase):
    def test_should_not_care_how_much_a_run_has_used_over_its_life(self) -> None:
        """A thread that has been used for months has consumed millions
        of tokens replaying its own history. That is a life, not a
        loop, and it must never be the reason a turn is refused."""
        _build_guard(total_tokens=50_000_000).enforce()  # should not raise

    def test_should_trip_on_a_run_burning_through_the_hour(self) -> None:
        guard = _build_guard()
        _burn(
            guard, TokenBudgetGuard.MAX_RUN_TOKENS_PER_WINDOW + 1,
            ago=timedelta(minutes=10),
        )

        with self.assertRaises(TokenBudgetExceeded) as ctx:
            guard.enforce()

        self.assertIn('last hour', str(ctx.exception))
        self.assertIn('try again', str(ctx.exception))

    def test_should_forget_a_burn_once_it_is_an_hour_old(self) -> None:
        """The way back: a tripped thread is usable again as soon as the
        window has moved on, which a lifetime ceiling never allowed."""
        guard = _build_guard()
        _burn(
            guard, TokenBudgetGuard.MAX_RUN_TOKENS_PER_WINDOW + 1,
            ago=TokenBudgetGuard.RUNAWAY_WINDOW + timedelta(minutes=1),
        )

        guard.enforce()  # should not raise

    def test_should_count_only_this_run(self) -> None:
        """Two agents in one channel are two runs; one on fire must not
        take the other down with it."""
        guard = _build_guard()
        other = AgentRun.objects.create(
            conversation=guard._conversation, agent_slug='maya',
        )
        _burn(
            guard, TokenBudgetGuard.MAX_RUN_TOKENS_PER_WINDOW + 1, run=other,
        )

        guard.enforce()  # should not raise

    def test_trips_when_last_turn_input_exceeded_per_turn_cap(self) -> None:
        guard = _build_guard()
        _seed_assistant_message(
            guard,
            input_tokens=TokenBudgetGuard.DEFAULT_MAX_TURN_INPUT_TOKENS + 5_000,
        )
        with self.assertRaises(TokenBudgetExceeded) as ctx:
            guard.enforce()
        self.assertIn('this model can read in one go', str(ctx.exception))

    def test_does_not_trip_for_a_normal_sized_recent_turn(self) -> None:
        guard = _build_guard()
        _seed_assistant_message(guard, input_tokens=20_000)
        guard.enforce()  # should not raise

    def test_first_ever_turn_is_allowed_through(self) -> None:
        # No assistant messages yet — the per-turn check should be a
        # no-op rather than booting the very first turn.
        _build_guard().enforce()  # should not raise

    def test_reads_only_assistant_messages_for_per_turn_check(self) -> None:
        # A huge user message must not be confused for the assistant's
        # last input — the per-turn check only cares about the last
        # LLM call we actually made.
        user = CustomUser.objects.create_user(
            email='budget-user-only@example.com', password='x', first_name='U',
        )
        project = Project.objects.create(
            user=user, name='UserOnly', archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        )
        convo = Conversation.objects.create(
            kind=ConversationKind.CHANNEL, project=project, topic='Long',
        )
        run = AgentRun.objects.create(conversation=convo, agent_slug='naledi')
        Message.objects.create(
            conversation=convo,
            role=MessageRole.USER,
            content_blocks=[{'type': 'text', 'text': 'long'}],
            sender_user=user,
            input_tokens=TokenBudgetGuard.DEFAULT_MAX_TURN_INPUT_TOKENS * 10,
        )
        TokenBudgetGuard(run, convo).enforce()  # should not raise


class _StubProvider:
    """Only the measurement surface the guard uses."""

    def __init__(self, counted: int | None) -> None:
        self.counted = counted
        self.calls = 0

    def count_tokens(self, *, system, messages, tools):
        self.calls += 1
        return self.counted


class TokenBudgetGuardMeasuresTheRequestTests(TestCase):
    """The guard used to extrapolate from the previous turn's recorded
    usage, so a conversation that once went over the ceiling stayed
    over it forever — no edit to history could bring it back. It now
    measures the request it is about to send."""

    def test_should_allow_a_turn_whose_measured_request_is_small(self) -> None:
        guard = _build_guard()
        _seed_assistant_message(guard, input_tokens=210_000)
        provider = _StubProvider(counted=40_000)

        guard.enforce(
            provider=provider, system='s',
            messages=[{'role': 'user', 'content': 'hi'}], tools=[],
        )

        self.assertEqual(provider.calls, 1)

    def test_should_trip_when_the_measured_request_is_over(self) -> None:
        guard = _build_guard()
        _seed_assistant_message(guard, input_tokens=210_000)
        provider = _StubProvider(counted=260_000)

        with self.assertRaises(TokenBudgetExceeded) as ctx:
            guard.enforce(
                provider=provider, system='s',
                messages=[{'role': 'user', 'content': 'hi'}], tools=[],
            )

        self.assertIn('260,000', str(ctx.exception))

    def test_should_fall_back_to_the_recorded_count_when_unmeasurable(
        self,
    ) -> None:
        guard = _build_guard()
        _seed_assistant_message(guard, input_tokens=210_000)

        with self.assertRaises(TokenBudgetExceeded):
            guard.enforce(
                provider=_StubProvider(counted=None), system='s',
                messages=[{'role': 'user', 'content': 'hi'}], tools=[],
            )

    def test_should_not_spend_a_count_on_a_comfortable_turn(self) -> None:
        """Measurement costs a round trip. A run nowhere near the
        ceiling cannot cross it in one step, so don't pay for it."""
        guard = _build_guard()
        _seed_assistant_message(guard, input_tokens=20_000)
        provider = _StubProvider(counted=999_999)

        guard.enforce(
            provider=provider, system='s',
            messages=[{'role': 'user', 'content': 'hi'}], tools=[],
        )

        self.assertEqual(provider.calls, 0)


class TurnCeilingTests(TestCase):
    """The ceiling is the model's, not a number we picked.

    A flat cap is wrong in both directions at once: it refused turns a
    million-token model would have read without blinking, and it waved
    through turns a 128k one cannot physically take.
    """

    def test_should_read_the_ceiling_off_the_model(self) -> None:
        from apps.ai.framework.models.catalog.anthropic import CLAUDE_OPUS_47

        ceiling = TokenBudgetGuard.turn_ceiling(CLAUDE_OPUS_47)

        self.assertGreater(ceiling, 900_000)
        self.assertLess(ceiling, CLAUDE_OPUS_47.chat.context_window)

    def test_should_leave_the_reply_room_in_the_window(self) -> None:
        """The window holds the request and the response together, so
        an input ceiling equal to the whole window would send a request
        the model has no room to answer."""
        from apps.ai.framework.models.catalog.anthropic import CLAUDE_OPUS_47

        profile = CLAUDE_OPUS_47.chat
        ceiling = TokenBudgetGuard.turn_ceiling(CLAUDE_OPUS_47)

        self.assertLessEqual(
            ceiling, profile.context_window - profile.max_output_tokens,
        )

    def test_should_hold_a_small_window_model_to_its_own_limit(self) -> None:
        """The direction the flat cap got backwards. GPT-4o reads 128k,
        and a 200k ceiling let a request past this guard that the
        provider was always going to refuse."""
        from apps.ai.framework.models.catalog.openai import GPT_4O

        self.assertLess(
            TokenBudgetGuard.turn_ceiling(GPT_4O),
            TokenBudgetGuard.DEFAULT_MAX_TURN_INPUT_TOKENS,
        )

    def test_should_fall_back_when_no_model_is_named(self) -> None:
        self.assertEqual(
            TokenBudgetGuard.turn_ceiling(None),
            TokenBudgetGuard.DEFAULT_MAX_TURN_INPUT_TOKENS,
        )

    def test_should_let_a_turn_the_model_can_read_through(self) -> None:
        """The reported bug: 211,891 tokens refused on a model that
        reads a million."""
        from apps.ai.framework.models.catalog.anthropic import CLAUDE_OPUS_47

        guard = _build_guard()
        _seed_assistant_message(guard, input_tokens=211_891)

        guard.enforce(model=CLAUDE_OPUS_47)  # should not raise

    def test_should_still_refuse_past_the_model_own_window(self) -> None:
        from apps.ai.framework.models.catalog.anthropic import CLAUDE_OPUS_47

        guard = _build_guard()
        _seed_assistant_message(guard, input_tokens=1_200_000)

        with self.assertRaises(TokenBudgetExceeded):
            guard.enforce(model=CLAUDE_OPUS_47)
