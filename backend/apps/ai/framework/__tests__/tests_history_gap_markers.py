"""`GapMarker` — replayed history says where the conversation went quiet."""

from __future__ import annotations

from datetime import datetime, timedelta

from django.core.cache import cache
from django.test import SimpleTestCase, TestCase
from django.utils import timezone

from apps.ai.framework.runner import HistorySerializer
from apps.ai.framework.runner.history_serializer import (
    GapMarker,
    TranscriptRenderer,
)
from apps.ai.models import (
    AgentRun,
    Conversation,
    ConversationKind,
    Message,
    MessageRole,
)
from apps.sprints.__tests__.factories import make_project, make_user


def _texts(serialized: list[dict]) -> list[str]:
    return [
        block['text']
        for entry in serialized
        for block in entry['content']
        if isinstance(block, dict) and block.get('type') == 'text'
    ]


class GapMarkerTests(SimpleTestCase):
    def setUp(self) -> None:
        self.now = timezone.now()

    def test_should_say_nothing_for_the_first_row(self) -> None:
        self.assertEqual(GapMarker().advance(self.now), '')

    def test_should_say_nothing_under_the_threshold(self) -> None:
        gaps = GapMarker(self.now - timedelta(minutes=59))
        self.assertEqual(gaps.advance(self.now), '')

    def test_should_name_the_silence_once_past_the_threshold(self) -> None:
        gaps = GapMarker(self.now - timedelta(days=3, hours=2))
        self.assertEqual(gaps.advance(self.now), '[3 days later]')

    def test_should_measure_each_row_from_the_one_before(self) -> None:
        gaps = GapMarker(self.now - timedelta(days=3))
        gaps.advance(self.now - timedelta(minutes=5))
        self.assertEqual(gaps.advance(self.now), '')

    def test_should_not_land_in_front_of_a_tool_result(self) -> None:
        content = [{'type': 'tool_result', 'tool_use_id': 't', 'content': '{}'}]
        self.assertIsNone(GapMarker.entry('[2 days later]', content))


class _GapTestCase(TestCase):
    def setUp(self) -> None:
        cache.clear()
        self.user = make_user()
        self.convo = Conversation.objects.create(
            kind=ConversationKind.ONE_TO_ONE, project=make_project(self.user),
            topic='Gaps',
        )
        self.run = AgentRun.objects.create(
            conversation=self.convo, agent_slug='naledi',
        )
        self.now = timezone.now()

    def _said(self, text: str, *, at: datetime) -> None:
        self._posted(
            MessageRole.USER, [{'type': 'text', 'text': text}],
            at=at, sender_user=self.user,
        )

    def _replied(self, text: str, *, at: datetime) -> None:
        self._posted(
            MessageRole.ASSISTANT, [{'type': 'text', 'text': text}],
            at=at, produced_by_run=self.run,
        )

    def _posted(self, role, blocks, *, at: datetime, **fields) -> None:
        message = Message.objects.create(
            conversation=self.convo, role=role, content_blocks=blocks, **fields,
        )
        Message.objects.filter(pk=message.pk).update(created_at=at)

    def _serialize(self) -> list[dict]:
        return HistorySerializer(self.convo, self.run).serialize()


class SerializedHistoryGapTests(_GapTestCase):
    def test_should_mark_a_silence_longer_than_an_hour(self) -> None:
        asked_at = self.now - timedelta(days=3, hours=2)
        self._said('Can you look at the migration?', at=asked_at)
        self._replied('Looking now.', at=asked_at + timedelta(minutes=1))
        self._said('Back again, any luck?', at=self.now)

        texts = _texts(self._serialize())

        self.assertEqual(
            texts[-2:], ['[3 days later]', 'Back again, any luck?'],
        )

    def test_should_stay_quiet_across_ordinary_turn_taking(self) -> None:
        self._said('First', at=self.now - timedelta(minutes=10))
        self._replied('Reply', at=self.now - timedelta(minutes=9))
        self._said('Second', at=self.now)

        self.assertFalse(
            any(text.endswith('later]') for text in _texts(self._serialize())),
        )

    def test_should_measure_from_the_cached_tail(self) -> None:
        asked_at = self.now - timedelta(days=14, hours=2)
        self._said('First', at=asked_at)
        self._replied('Reply', at=asked_at + timedelta(minutes=1))
        self._serialize()

        self._said('Picking this back up', at=self.now)
        texts = _texts(self._serialize())

        self.assertEqual(texts[-2:], ['[14 days later]', 'Picking this back up'])

    def test_should_keep_a_tool_result_first_in_its_turn(self) -> None:
        self._posted(
            MessageRole.ASSISTANT,
            [{'type': 'tool_use', 'id': 'toolu_1', 'name': 'read_task', 'input': {}}],
            at=self.now - timedelta(days=2), produced_by_run=self.run,
        )
        self._posted(
            MessageRole.USER,
            [{'type': 'tool_result', 'tool_use_id': 'toolu_1', 'content': '{}'}],
            at=self.now, produced_by_run=self.run,
        )

        serialized = self._serialize()

        self.assertEqual(serialized[-1]['content'][0]['type'], 'tool_result')
        self.assertFalse(any(text.endswith('later]') for text in _texts(serialized)))


class TranscriptGapTests(_GapTestCase):
    def test_should_note_the_gap_for_the_summariser(self) -> None:
        asked_at = self.now - timedelta(days=9, hours=2)
        self._said('Where did we land on auth?', at=asked_at)
        self._replied('Sessions, not JWT.', at=asked_at + timedelta(minutes=2))
        self._said('Right, resuming that now.', at=self.now)

        rendered = TranscriptRenderer(
            list(self.convo.messages.order_by('created_at')),
        ).render()

        self.assertIn(
            'Sessions, not JWT.\n\n[9 days later]\n\nTobi: Right, resuming that now.',
            rendered,
        )
