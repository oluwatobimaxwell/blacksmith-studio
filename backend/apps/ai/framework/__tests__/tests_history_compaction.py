"""Tests for context budgeting and history compaction.

The budget is derived from the model's own window rather than a flat
number, and a fold only happens once the conversation no longer fits
what is left after the system prompt, the tools and the reply.
"""

from __future__ import annotations

from typing import Any

from django.test import TestCase

from apps.ai.framework.models import (
    CLAUDE_HAIKU_45,
    CLAUDE_SONNET_46,
    GPT_4O,
)
from apps.ai.framework.models.providers.base import ProviderResponse
from apps.ai.framework.runner import (
    ContextBudget,
    HistoryCompactor,
    HistorySerializer,
    TokenEstimator,
)
from apps.ai.framework.runner.context_budget import (
    MIN_SAFETY_MARGIN_TOKENS,
    SAFETY_MARGIN_RATIO,
)
from apps.ai.models import (
    AgentRun,
    LLMUsage,
    LLMUsageKind,
    Conversation,
    ConversationKind,
    ConversationSummary,
    Message,
    MessageRole,
)
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser

BRIEF = 'DECISIONS AND CONCLUSIONS\n- Tobi and Naledi settled on Postgres.'


class _StubProvider:
    """Stands in for the provider the turn is already holding."""

    def __init__(self, *, text: str = BRIEF, fails: bool = False,
                 stop_reason: str = 'end_turn') -> None:
        self.calls: list[dict[str, Any]] = []
        self._text = text
        self._fails = fails
        self._stop_reason = stop_reason

    def generate(self, **kwargs: Any) -> ProviderResponse:
        self.calls.append(kwargs)
        if self._fails:
            raise RuntimeError('provider unavailable')
        return ProviderResponse(
            content_blocks=[{'type': 'text', 'text': self._text}],
            stop_reason=self._stop_reason,
            input_tokens=1_000,
            output_tokens=200,
        )


def _conversation(email: str) -> tuple[Conversation, AgentRun, CustomUser]:
    user = CustomUser.objects.create_user(
        email=email, password='x', first_name='Tobi', last_name='Sholanke',
    )
    project = Project.objects.create(
        user=user, name='Compaction', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )
    convo = Conversation.objects.create(
        kind=ConversationKind.CHANNEL, project=project, topic='Storage',
    )
    run = AgentRun.objects.create(conversation=convo, agent_slug='naledi')
    return convo, run, user


def _exchange(convo, user, run, i: int, *, chars: int = 400) -> None:
    Message.objects.create(
        conversation=convo, role=MessageRole.USER, sender_user=user,
        content_blocks=[{'type': 'text', 'text': f'q{i} ' + 'x' * chars}],
    )
    Message.objects.create(
        conversation=convo, role=MessageRole.ASSISTANT, produced_by_run=run,
        content_blocks=[{'type': 'text', 'text': f'a{i} ' + 'y' * chars}],
    )


def _texts(serialized: list[dict[str, Any]]) -> str:
    return ' '.join(
        block.get('text', '')
        for entry in serialized
        for block in entry['content']
        if isinstance(block, dict) and block.get('type') == 'text'
    )


class ContextBudgetTests(TestCase):
    def test_should_take_the_window_from_the_model(self) -> None:
        big = ContextBudget(CLAUDE_SONNET_46).input_ceiling
        small = ContextBudget(CLAUDE_HAIKU_45).input_ceiling

        # A 1M model gets far more room than a 200K one — the whole
        # point of deriving this rather than assuming a flat cap.
        self.assertGreater(big, small)
        window = CLAUDE_SONNET_46.chat.context_window
        self.assertEqual(
            big,
            window
            - CLAUDE_SONNET_46.chat.max_output_tokens
            - int(window * SAFETY_MARGIN_RATIO),
        )

    def test_should_reserve_room_for_the_reply(self) -> None:
        budget = ContextBudget(CLAUDE_HAIKU_45)
        self.assertLess(
            budget.input_ceiling, CLAUDE_HAIKU_45.chat.context_window,
        )

    def test_should_charge_the_system_prompt_and_tools_to_the_budget(
        self,
    ) -> None:
        budget = ContextBudget(CLAUDE_SONNET_46)
        system = 'You are Naledi. ' * 1_000
        tools = [{'name': 'read_sprint', 'input_schema': {'x': 'y' * 2_000}}]

        overhead = budget.overhead_for(system=system, tools=tools)
        bare = budget.for_messages()
        loaded = budget.for_messages(overhead=overhead)

        self.assertEqual(bare, budget.input_ceiling)
        self.assertLess(loaded, bare)
        # What they cost is exactly what the messages lose.
        self.assertEqual(bare - loaded, overhead)

    def test_should_scale_the_margin_with_the_window(self) -> None:
        """A flat margin is least protective exactly where there is
        most content to be wrong about — 8k is 6% of a 128K window but
        under 1% of 1M."""
        big = ContextBudget(CLAUDE_SONNET_46)
        small = ContextBudget(GPT_4O)

        self.assertGreater(big.safety_margin, small.safety_margin)
        self.assertEqual(
            big.safety_margin,
            int(CLAUDE_SONNET_46.chat.context_window * SAFETY_MARGIN_RATIO),
        )

    def test_should_keep_a_floor_under_the_margin(self) -> None:
        # 5% of a 128K window is 6,400 — under the floor, so the floor
        # is what binds. Asserted as equality: `assertGreaterEqual`
        # would hold even if the floor were deleted.
        self.assertLess(
            int(GPT_4O.chat.context_window * SAFETY_MARGIN_RATIO),
            MIN_SAFETY_MARGIN_TOKENS,
        )
        self.assertEqual(
            ContextBudget(GPT_4O).safety_margin, MIN_SAFETY_MARGIN_TOKENS,
        )

    def test_should_fall_back_when_the_model_has_no_chat_profile(self) -> None:
        self.assertGreater(ContextBudget(None).input_ceiling, 0)


class HistoryCompactorTests(TestCase):
    def setUp(self) -> None:
        self.convo, self.run, self.user = _conversation('fold@example.com')

    def _fold(self, provider, *, budget: int, protect_from=None) -> bool:
        messages = HistorySerializer(self.convo, self.run).serialize()
        return HistoryCompactor(self.convo, self.run).compact_if_needed(
            provider=provider, messages=messages, budget=budget,
            protect_from=protect_from,
        )

    def test_should_leave_a_conversation_that_fits_alone(self) -> None:
        for i in range(20):
            _exchange(self.convo, self.user, self.run, i)
        provider = _StubProvider()

        # Budget far above what this thread costs — nothing to do.
        self.assertFalse(self._fold(provider, budget=1_000_000))
        self.assertEqual(provider.calls, [])
        self.assertFalse(ConversationSummary.objects.exists())

    def test_should_fold_once_the_thread_outgrows_the_budget(self) -> None:
        for i in range(20):
            _exchange(self.convo, self.user, self.run, i)

        self.assertTrue(self._fold(_StubProvider(), budget=2_000))

        checkpoint = ConversationSummary.latest_for(self.convo)
        self.assertIsNotNone(checkpoint)
        self.assertEqual(checkpoint.summary_text, BRIEF)
        self.assertGreaterEqual(
            checkpoint.folded_message_count,
            HistoryCompactor.MIN_FOLDED_MESSAGES,
        )

    def test_should_leave_the_kept_tail_inside_the_budget(self) -> None:
        for i in range(20):
            _exchange(self.convo, self.user, self.run, i)
        budget = 2_000

        self.assertTrue(self._fold(_StubProvider(), budget=budget))

        replayed = HistorySerializer(self.convo, self.run).serialize()
        self.assertLessEqual(
            TokenEstimator.for_messages(replayed), budget,
        )

    def test_should_keep_the_turn_in_flight_out_of_the_fold(self) -> None:
        for i in range(20):
            _exchange(self.convo, self.user, self.run, i)
        in_flight = Message.objects.create(
            conversation=self.convo, role=MessageRole.USER,
            sender_user=self.user,
            content_blocks=[{'type': 'text', 'text': 'the live question'}],
        )

        self.assertTrue(
            self._fold(_StubProvider(), budget=2_000, protect_from=in_flight),
        )

        checkpoint = ConversationSummary.latest_for(self.convo)
        self.assertLess(
            checkpoint.covers_through.created_at, in_flight.created_at,
        )

    def test_should_not_cut_where_a_tool_result_would_be_orphaned(self) -> None:
        for i in range(30):
            Message.objects.create(
                conversation=self.convo, role=MessageRole.ASSISTANT,
                produced_by_run=self.run,
                content_blocks=[
                    {'type': 'text', 'text': f'step {i} ' + 'x' * 400},
                    {'type': 'tool_use', 'id': f't{i}', 'name': 'read',
                     'input': {}},
                ],
            )
            Message.objects.create(
                conversation=self.convo, role=MessageRole.USER,
                produced_by_run=self.run,
                content_blocks=[
                    {'type': 'tool_result', 'tool_use_id': f't{i}',
                     'content': 'ok ' + 'y' * 400},
                ],
            )

        self.assertTrue(self._fold(_StubProvider(), budget=2_000))

        checkpoint = ConversationSummary.latest_for(self.convo)
        first_kept = checkpoint.tail_of(
            self.convo.messages.order_by('created_at'),
        ).first()
        self.assertFalse(
            any(
                b.get('type') == 'tool_result'
                for b in first_kept.content_blocks
            ),
        )

    def test_should_fold_on_the_providers_count_when_the_estimate_is_low(
        self,
    ) -> None:
        """chars/4 under-counts code and JSON badly, and under-counting
        reads as "this still fits". The provider's own count for the
        last turn is exact, so whichever is larger decides."""
        for i in range(20):
            _exchange(self.convo, self.user, self.run, i, chars=10)
        messages = HistorySerializer(self.convo, self.run).serialize()
        budget = 5_000
        # The estimate alone says this thread fits comfortably.
        self.assertLess(TokenEstimator.for_messages(messages), budget)

        # The provider says the last request actually cost far more.
        # Recorded on LLMUsage, and mostly as cache reads — which is
        # exactly where an Anthropic prompt's bulk is reported and why
        # `Message.input_tokens` alone would read as almost nothing.
        LLMUsage.objects.create(
            conversation=self.convo, kind=LLMUsageKind.AGENT_TURN,
            provider='stub', model='stub',
            input_tokens=500, cached_input_tokens=49_500,
        )

        self.assertTrue(
            HistoryCompactor(self.convo, self.run).compact_if_needed(
                provider=_StubProvider(), messages=messages, budget=budget,
            ),
        )

    def test_should_ignore_a_recording_from_before_the_last_fold(self) -> None:
        """A recording made before a fold describes a request that
        still carried the folded history. Trusting it would re-fold a
        thread that has already been cut down."""
        for i in range(20):
            _exchange(self.convo, self.user, self.run, i, chars=10)
        LLMUsage.objects.create(
            conversation=self.convo, kind=LLMUsageKind.AGENT_TURN,
            provider='stub', model='stub', input_tokens=50_000,
        )
        ConversationSummary.objects.create(
            conversation=self.convo,
            covers_through=self.convo.messages.order_by('created_at')[0],
            summary_text=BRIEF, folded_message_count=1,
        )
        messages = HistorySerializer(self.convo, self.run).serialize()

        self.assertFalse(
            HistoryCompactor(self.convo, self.run).compact_if_needed(
                provider=_StubProvider(), messages=messages, budget=5_000,
            ),
        )

    def test_should_not_fold_when_only_the_system_prompt_is_large(self) -> None:
        """The recording covers the whole request; the budget covers
        the messages. Without taking the overhead off, a big persona
        reads as an oversized conversation."""
        for i in range(20):
            _exchange(self.convo, self.user, self.run, i, chars=10)
        LLMUsage.objects.create(
            conversation=self.convo, kind=LLMUsageKind.AGENT_TURN,
            provider='stub', model='stub', input_tokens=40_000,
        )
        messages = HistorySerializer(self.convo, self.run).serialize()

        # Nearly all of that 40k was the system prompt and tools.
        self.assertFalse(
            HistoryCompactor(self.convo, self.run).compact_if_needed(
                provider=_StubProvider(), messages=messages,
                budget=5_000, overhead=39_000,
            ),
        )

    def test_should_write_no_checkpoint_when_the_summariser_fails(self) -> None:
        for i in range(20):
            _exchange(self.convo, self.user, self.run, i)

        self.assertFalse(self._fold(_StubProvider(fails=True), budget=2_000))
        self.assertFalse(ConversationSummary.objects.exists())

    def test_should_discard_a_brief_that_did_not_finish(self) -> None:
        # Truncated or paused mid-write: worse than no brief, since it
        # stands in for those messages permanently.
        for i in range(20):
            _exchange(self.convo, self.user, self.run, i)

        self.assertFalse(
            self._fold(
                _StubProvider(stop_reason='max_tokens'), budget=2_000,
            ),
        )
        self.assertFalse(ConversationSummary.objects.exists())

    def test_should_carry_the_previous_brief_into_the_next_fold(self) -> None:
        for i in range(20):
            _exchange(self.convo, self.user, self.run, i)
        self.assertTrue(self._fold(_StubProvider(), budget=2_000))
        for i in range(20, 40):
            _exchange(self.convo, self.user, self.run, i)

        provider = _StubProvider(text='SECOND BRIEF')
        self.assertTrue(self._fold(provider, budget=2_000))

        # Nothing is lost across folds: the earlier brief is an input
        # to the later one.
        self.assertIn(BRIEF, _texts(provider.calls[-1]['messages']))
        self.assertEqual(
            ConversationSummary.latest_for(self.convo).summary_text,
            'SECOND BRIEF',
        )

    def test_should_attempt_at_most_once_per_turn(self) -> None:
        for i in range(20):
            _exchange(self.convo, self.user, self.run, i)
        compactor = HistoryCompactor(self.convo, self.run)
        messages = HistorySerializer(self.convo, self.run).serialize()
        provider = _StubProvider(fails=True)

        for _ in range(3):
            compactor.compact_if_needed(
                provider=provider, messages=messages, budget=2_000,
            )

        # A failed fold won't succeed on the next pass of the same tool
        # loop — the history has grown by one tool result.
        self.assertEqual(len(provider.calls), 1)


class CompactedReplayTests(TestCase):
    def setUp(self) -> None:
        self.convo, self.run, self.user = _conversation('replay@example.com')
        for i in range(6):
            _exchange(self.convo, self.user, self.run, i, chars=20)

    def _checkpoint(self, folded: int = 6) -> ConversationSummary:
        boundary = self.convo.messages.order_by('created_at')[folded - 1]
        return ConversationSummary.objects.create(
            conversation=self.convo, covers_through=boundary,
            summary_text=BRIEF, folded_message_count=folded,
        )

    def test_should_replay_the_brief_in_place_of_folded_messages(self) -> None:
        self._checkpoint()

        rendered = _texts(HistorySerializer(self.convo, self.run).serialize())

        self.assertIn(BRIEF, rendered)
        self.assertIn('EARLIER CONVERSATION — COMPACTED', rendered)
        self.assertNotIn('q0 ', rendered)
        self.assertIn('q3 ', rendered)

    def test_should_prepend_the_brief_only_once_across_calls(self) -> None:
        # The brief is added after the entry cache is written, so a
        # second call must not stack a second copy on top.
        self._checkpoint()
        serializer = HistorySerializer(self.convo, self.run)

        serializer.serialize()
        rendered = _texts(serializer.serialize())

        self.assertEqual(rendered.count('EARLIER CONVERSATION'), 1)
