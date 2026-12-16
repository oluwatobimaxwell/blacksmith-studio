"""A view drawn from the codebase, landing in the thread.

The load-bearing property is that it lands the way a turn's own canvas
does: document on its own row, a `render_canvas` block the client
already knows how to draw, and a call the replay can pair.
"""

from __future__ import annotations

from typing import Any, Iterator
from unittest.mock import patch

from django.test import TestCase

from services.developer.spend import Spend

from apps.ai.framework.canvas import MAX_CANVAS_WIDTH, MAX_HTML_CHARS
from apps.ai.framework.runner.history_serializer.orphan_repair import OrphanToolRepair
from apps.ai.models import Message, MessageCanvas, MessageRole
from apps.ai.services.codebase_design import (
    CodebaseDesignJob,
    CodebaseDesignThread,
    DesignResult,
)
from apps.ai.__tests__._helpers import build_thread

HTML = (
    '<!DOCTYPE html><html><head><style>'
    ':root{--ink:#111;--paper:#fff}[data-theme="dark"]{--ink:#eee;--paper:#111}'
    'body{margin:0;background:var(--paper);color:var(--ink)}'
    '</style></head><body><nav>Atlas</nav><main><h1>Settings</h1>'
    '<form><input name="name"><button>Save</button></form></main>'
    '<script>document.querySelector("form").addEventListener("submit",'
    'e=>e.preventDefault())</script></body></html>'
)
REMOTE_SCRIPT = HTML.replace('<script>', '<script src="https://cdn.x/a.js">')


def _design(html: str = HTML) -> DesignResult:
    return DesignResult(
        title='Settings page',
        summary='Profile form in the app shell',
        html=html,
        width=1200,
        reply='Here is the settings page, on the real nav rail.',
    )


def _done(design: DesignResult | None) -> dict[str, Any]:
    if design is None:
        return {'kind': 'done', 'ok': False, 'structured': None}
    return {'kind': 'done', 'ok': True, 'structured': design.model_dump()}


class FakeDeveloper:
    """Answers each `watch` with the next scripted design."""

    def __init__(self, *designs: DesignResult | None) -> None:
        self._designs = list(designs)
        self.calls: list[dict[str, Any]] = []

    def watch(
        self, prompt: str, *, schema: Any = None, kind: str = '',
    ) -> Iterator[dict[str, Any]]:
        self.calls.append({'prompt': prompt, 'schema': schema, 'kind': kind})
        yield {'kind': 'tool', 'name': 'Read', 'summary': 'path=/workspace/p/theme.ts'}
        yield _done(self._designs.pop(0))


class _ThreadCase(TestCase):
    def setUp(self) -> None:
        self.user, self.convo, self.run = build_thread('ada@example.com')
        self.thread = CodebaseDesignThread(self.convo, self.run)

    def _message(self) -> Message:
        """The thread's own message: the newest assistant turn, since a
        test may have drawn an earlier view for it to revise."""
        return (
            Message.objects
            .filter(conversation=self.convo, role=MessageRole.ASSISTANT)
            .order_by('-created_at')
            .first()
        )

    def _canvas_block(self) -> dict[str, Any]:
        return next(
            block for block in self._message().content_blocks
            if block['type'] == 'tool_use'
        )


class CodebaseDesignDrawingCardTests(_ThreadCase):
    """While the view is on its way, the thread shows the card it will
    become, with the progress on it."""

    def setUp(self) -> None:
        super().setUp()
        self.thread = CodebaseDesignThread(
            self.convo, self.run, brief='The settings page, with a danger zone',
        )
        self.thread.open()

    def test_should_open_as_a_card_being_drawn(self) -> None:
        block = self._message().content_blocks[0]

        self.assertEqual(block['type'], 'tool_use')
        self.assertEqual(block['name'], 'render_canvas')
        self.assertTrue(block['input']['drawing'])
        self.assertEqual(block['input']['title'], 'The settings page, with a danger zone')
        self.assertEqual(block['input']['progress'], 'Reading the frontend…')
        self.assertNotIn('canvas_id', block['input'])

    def test_should_write_the_progress_on_the_card(self) -> None:
        self.thread._last_write = 0  # past the throttle

        self.thread.progress({
            'kind': 'tool', 'name': 'Read', 'summary': 'file_path=/workspace/a/theme.ts',
        })

        block = self._message().content_blocks[0]
        self.assertTrue(block['input']['drawing'])
        self.assertEqual(block['input']['progress'], 'reading `theme.ts`')

    def test_should_become_the_finished_view_in_place(self) -> None:
        self.thread.close_with_canvas(_design())

        blocks = self._message().content_blocks
        self.assertFalse(any(b.get('input', {}).get('drawing') for b in blocks))
        self.assertEqual(self._canvas_block()['input']['title'], 'Settings page')
        self.assertEqual(Message.objects.filter(conversation=self.convo).count(), 1)

    def test_should_read_as_a_sentence_to_the_model(self) -> None:
        """Replayed as a call, a card being drawn would look like one the
        model made and never got an answer to."""
        from apps.ai.framework.runner.canvas_extractor import CanvasExtractor

        shaped = CanvasExtractor.replay_shape(self._message().content_blocks[0])

        self.assertEqual(shaped['type'], 'text')
        self.assertIn('being drawn', shaped['text'])
        self.assertIn('settings page', shaped['text'])

    def test_should_say_so_in_words_when_nothing_could_be_drawn(self) -> None:
        self.thread.close(None)

        blocks = self._message().content_blocks
        self.assertEqual(blocks[0]['type'], 'text')
        self.assertEqual(blocks[0]['text'], self.thread.unavailable)


class CodebaseDesignThreadTests(_ThreadCase):
    def setUp(self) -> None:
        super().setUp()
        self.thread.open()

    def test_should_land_as_a_render_canvas_block_the_client_can_draw(
        self,
    ) -> None:
        verdict = self.thread.close_with_canvas(_design())

        self.assertTrue(verdict.is_valid)
        block = self._canvas_block()
        self.assertEqual(block['name'], 'render_canvas')
        canvas = MessageCanvas.objects.get(pk=block['input']['canvas_id'])
        self.assertEqual(canvas.html, HTML)
        self.assertEqual(canvas.message_id, self._message().pk)
        self.assertEqual(canvas.design_width, 1200)

    def test_should_keep_the_document_off_the_message(self) -> None:
        self.thread.close_with_canvas(_design())

        kept = self._canvas_block()['input']['html']
        self.assertLess(len(kept), len(HTML))
        self.assertTrue(kept.startswith('<!DOCTYPE html>'))

    def test_should_lead_with_the_reply_in_the_agents_voice(self) -> None:
        self.thread.close_with_canvas(_design())

        blocks = self._message().content_blocks
        self.assertEqual(blocks[0]['type'], 'text')
        self.assertIn('settings page', blocks[0]['text'])

    def test_should_leave_the_call_for_replay_repair_to_answer(self) -> None:
        """The asking turn's own reply usually lands after this message
        opened, so a result written now would not be in the next
        message — and a second answer for an id the repair has already
        paired is what the API rejects. The repair's own answer for a
        canvas already says: rendered, do not draw it again."""
        self.thread.close_with_canvas(_design())

        self.assertFalse(
            Message.objects.filter(
                conversation=self.convo, role=MessageRole.USER,
            ).exists(),
        )
        repaired = OrphanToolRepair.repair([
            {'role': 'assistant', 'content': self._message().content_blocks},
            {'role': 'assistant', 'content': [{'type': 'text', 'text': 'Drawing it.'}]},
        ])
        answer = repaired[1]['content'][0]
        self.assertEqual(answer['type'], 'tool_result')
        self.assertEqual(answer['tool_use_id'], self._canvas_block()['id'])
        self.assertFalse(answer['is_error'])
        self.assertIn('do not render it again', answer['content'])

    def test_should_forget_the_cached_opening_line_once_closed(self) -> None:
        """A turn serialised while this read "Reading the frontend…"
        cached that line for the row; without a bump the model would
        never see the view it is supposed to have drawn."""
        with patch(
            'apps.ai.framework.runner.history_serializer.entry_cache.'
            'SerializedEntryCache.invalidate',
        ) as invalidate, self.captureOnCommitCallbacks(execute=True):
            self.thread.close_with_canvas(_design())

        invalidate.assert_called_once_with(self.convo.pk)

    def test_should_land_as_a_new_version_when_asked(self) -> None:
        """A grounded redraw of a view already in the thread is the
        next version of it, exactly as a chat-drawn one would be."""
        from apps.ai.framework.runner import MessagePersister

        earlier = MessagePersister(self.convo, self.run, self.user).append_assistant(
            [{
                'type': 'tool_use', 'id': 'toolu_0', 'name': 'render_canvas',
                'input': {'title': 'Settings page', 'summary': '', 'html': HTML},
            }],
            stop_reason='tool_use', input_tokens=0, output_tokens=0,
        )
        first = MessageCanvas.objects.get(message=earlier)
        Message.objects.create(
            conversation=self.convo, role=MessageRole.USER,
            sender_user=self.user,
            content_blocks=[{'type': 'text', 'text': 'Make it sticky'}],
        )

        verdict = self.thread.close_with_canvas(_design(), revises=str(first.id))

        self.assertTrue(verdict.is_valid)
        latest = MessageCanvas.objects.get(revises=first)
        self.assertEqual(latest.version, 2)
        self.assertEqual(latest.html, HTML)

    def test_should_refuse_a_document_the_sandbox_would_blank(self) -> None:
        verdict = self.thread.close_with_canvas(_design(REMOTE_SCRIPT))

        self.assertFalse(verdict.is_valid)
        self.assertIn('inline', verdict.message.lower())
        self.assertFalse(MessageCanvas.objects.exists())
        # Still on its way, as far as the reader can see: the job may
        # try again, and only its last word closes the card.
        self.assertTrue(self._message().content_blocks[0]['input']['drawing'])


class CodebaseDesignJobTests(_ThreadCase):
    def _run(self, developer: Any) -> bool:
        with self.thread.opened():
            return CodebaseDesignJob(
                developer, self.thread, brief='the settings page',
            ).run()

    def _text(self) -> str:
        return self._message().content_blocks[0].get('text', '')

    def test_should_post_the_view(self) -> None:
        developer = FakeDeveloper(_design())

        self.assertTrue(self._run(developer))
        self.assertEqual(MessageCanvas.objects.count(), 1)
        sent = developer.calls[0]
        self.assertIn('the settings page', sent['prompt'])
        self.assertEqual(sent['schema'], DesignResult.model_json_schema())
        self.assertEqual(sent['kind'], Spend.DESIGN)
        self.assertNotIn('previous attempt', sent['prompt'])

    def test_should_try_once_more_with_the_reason_a_document_was_refused(
        self,
    ) -> None:
        developer = FakeDeveloper(_design(REMOTE_SCRIPT), _design())

        self.assertTrue(self._run(developer))
        self.assertEqual(len(developer.calls), 2)
        self.assertIn('previous attempt', developer.calls[1]['prompt'])
        self.assertIn('inline', developer.calls[1]['prompt'].lower())
        self.assertEqual(MessageCanvas.objects.count(), 1)

    def test_should_stop_after_the_second_refusal(self) -> None:
        developer = FakeDeveloper(_design(REMOTE_SCRIPT), _design(REMOTE_SCRIPT))

        self.assertFalse(self._run(developer))
        self.assertEqual(len(developer.calls), 2)
        self.assertEqual(self._text(), self.thread.refused)

    def test_should_say_the_codebase_was_unreachable(self) -> None:
        self.assertFalse(self._run(FakeDeveloper(None)))
        self.assertEqual(self._text(), self.thread.unavailable)

    def test_should_still_close_when_the_developer_raises(self) -> None:
        class Broken:
            def watch(self, prompt, *, schema=None, kind=''):
                raise RuntimeError('sidecar down')
                yield  # pragma: no cover

        self.assertFalse(self._run(Broken()))
        self.assertEqual(self._text(), self.thread.unavailable)


class DesignResultTests(TestCase):
    def test_should_read_the_sidecars_answer(self) -> None:
        design = DesignResult.of(_done(_design())['structured'])

        self.assertEqual(design.title, 'Settings page')
        self.assertEqual(design.width, 1200)

    def test_should_be_none_for_anything_that_is_not_a_design(self) -> None:
        self.assertIsNone(DesignResult.of(None))
        self.assertIsNone(DesignResult.of('<html>'))
        self.assertIsNone(DesignResult.of({'title': 'x'}))

    def test_should_hold_the_sidecar_to_the_canvas_limits(self) -> None:
        """The schema is what the CLI enforces, so a design that fits
        it fits the canvas — the same numbers the validator uses."""
        schema = DesignResult.model_json_schema()

        self.assertEqual(schema['properties']['html']['maxLength'], MAX_HTML_CHARS)
        self.assertEqual(schema['properties']['width']['maximum'], MAX_CANVAS_WIDTH)
        for key in ('title', 'summary', 'html', 'width', 'reply'):
            self.assertIn(key, schema['required'])
