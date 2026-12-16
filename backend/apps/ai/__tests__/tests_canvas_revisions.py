"""Changing a view that already exists.

The reader says "make the header sticky" about a dashboard drawn three
turns ago. The agent finds its id with `list_canvases` and draws the
whole document again with `revises` set. The load-bearing properties:
the new drawing is the next version of that view rather than a second
view, every listing shows only the latest, and a bad id costs nothing
but a note.
"""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.sprints.models import Sprint, SprintStatus

from apps.ai.framework.runner import MessagePersister
from apps.ai.framework.runner.canvas_extractor import CanvasExtractor
from apps.ai.models import CanvasAttachment, Message, MessageCanvas, MessageRole
from apps.ai.serializers import MessageCanvasSerializer
from apps.ai.__tests__._helpers import build_thread

HTML = (
    '<!DOCTYPE html><html><body><svg viewBox="0 0 200 80">'
    '<rect width="60" height="30"/></svg></body></html>'
)


class CanvasRevisionWorld(TestCase):
    def setUp(self) -> None:
        self.user, self.convo, self.run = build_thread('ada@example.com')
        self.persister = MessagePersister(self.convo, self.run, self.user)

    def _draw(self, title: str = 'Dashboard', **extra) -> tuple[Message, MessageCanvas | None]:
        """One view on its own turn: the reader asks, the agent draws."""
        Message.objects.create(
            conversation=self.convo, role=MessageRole.USER,
            sender_user=self.user,
            content_blocks=[{'type': 'text', 'text': f'Now {title}'}],
        )
        message = self.persister.append_assistant(
            [{
                'type': 'tool_use', 'id': 'toolu_1', 'name': 'render_canvas',
                'input': {'title': title, 'summary': '', 'html': HTML, **extra},
            }],
            stop_reason='tool_use', input_tokens=0, output_tokens=0,
        )
        message.refresh_from_db()
        return message, MessageCanvas.objects.filter(message=message).first()


class CanvasRevisionTests(CanvasRevisionWorld):
    def test_should_land_as_the_next_version_of_the_view_it_names(self) -> None:
        _, first = self._draw()

        message, second = self._draw(revises=str(first.id))

        self.assertIsNotNone(second)
        self.assertNotEqual(second.id, first.id)
        self.assertEqual(second.version, 2)
        self.assertEqual(second.revises_id, first.id)
        block = message.content_blocks[0]['input']
        self.assertEqual(block['revises'], str(first.id))
        self.assertEqual(block['version'], 2)
        self.assertEqual(block['canvas_id'], str(second.id))

    def test_should_keep_the_earlier_version_where_it_was_said(self) -> None:
        """The thread is a record. The earlier card still opens the
        earlier document; only the lists move on."""
        _, first = self._draw()
        self._draw(revises=str(first.id))

        first.refresh_from_db()
        self.assertEqual(first.version, 1)
        self.assertEqual(MessageCanvas.objects.count(), 2)

    def test_should_follow_a_stale_id_to_the_latest_version(self) -> None:
        """A reader asking for a third change is still talking about
        "the dashboard"; an old id updates the lineage, not a fork."""
        _, first = self._draw()
        _, second = self._draw(revises=str(first.id))

        _, third = self._draw(revises=str(first.id))

        self.assertEqual(third.version, 3)
        self.assertEqual(third.revises_id, second.id)

    def test_should_draw_a_new_view_when_the_id_names_nothing(self) -> None:
        """Losing the drawing over a bad id would be the wrong trade."""
        message, canvas = self._draw(revises='not-an-id')

        self.assertIsNotNone(canvas)
        self.assertEqual(canvas.version, 1)
        self.assertIsNone(canvas.revises_id)
        block = message.content_blocks[0]['input']
        self.assertNotIn('revises', block)
        self.assertIn('list_canvases', block['revises_error'])

    def test_should_not_revise_a_view_from_another_thread(self) -> None:
        _, other_convo, other_run = build_thread('bob@example.com')
        elsewhere = MessageCanvas.objects.create(
            message=Message.objects.create(
                conversation=other_convo, role=MessageRole.ASSISTANT,
                produced_by_run=other_run, content_blocks=[],
            ),
            title='Theirs', html=HTML,
        )

        message, canvas = self._draw(revises=str(elsewhere.id))

        self.assertEqual(canvas.version, 1)
        self.assertIn('revises_error', message.content_blocks[0]['input'])

    def test_should_carry_filings_to_the_new_version(self) -> None:
        """A sprint that had the dashboard filed against it has the
        dashboard, not the dashboard as it was last Tuesday."""
        today = timezone.now().date()
        sprint = Sprint.objects.create(
            project=self.convo.project, number=1, code='ATL', name='S1',
            status=SprintStatus.PLANNED,
            start_date=today, end_date=today + timedelta(days=14),
        )
        _, first = self._draw()
        filing = CanvasAttachment.objects.create(canvas=first, sprint=sprint)

        _, second = self._draw(revises=str(first.id))

        filing.refresh_from_db()
        self.assertEqual(filing.canvas_id, second.id)
        self.assertFalse(first.attachments.exists())

    def test_should_list_only_the_latest_version(self) -> None:
        _, first = self._draw()
        _, second = self._draw(revises=str(first.id))

        self.assertEqual(
            list(MessageCanvas.objects.in_conversation(self.convo)), [second],
        )

    def test_should_serve_the_version_with_the_document(self) -> None:
        _, first = self._draw()
        _, second = self._draw(revises=str(first.id))

        data = MessageCanvasSerializer(second).data

        self.assertEqual(data['version'], 2)
        self.assertEqual(str(data['revises']), str(first.id))

    def test_should_replay_the_revision_to_the_model(self) -> None:
        """Its own past call, as it made it: a real id it got from a
        listing is a worked example, not an invitation to invent one."""
        _, first = self._draw()
        message, _ = self._draw(revises=str(first.id))

        shaped = CanvasExtractor.replay_shape(message.content_blocks[0])

        self.assertEqual(shaped['input']['revises'], str(first.id))
        self.assertNotIn('canvas_id', shaped['input'])
