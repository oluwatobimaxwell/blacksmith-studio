"""Behaviour for canvas hoisting and the canvas endpoint.

The load-bearing property is that a canvas document never survives
inside `Message.content_blocks`. `HistorySerializer` replays every
block to the model on every turn and every tool-loop pass, so a body
left where it was emitted is re-billed for the life of the thread —
the same failure that put `MAX_TEXT_BLOCK_CHARS` in the serializer
when attachment bodies lived inline.
"""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.users.models import CustomUser

from apps.ai.agent_slugs import AgentSlug
from apps.ai.framework.canvas import DEFAULT_CANVAS_WIDTH, MAX_CANVAS_WIDTH
from apps.ai.framework.runner import HistorySerializer, MessagePersister
from apps.ai.models import AgentRun, Message, MessageCanvas, MessageRole
from apps.ai.__tests__._helpers import build_thread

#: Long enough for the replay head to be a *slice* of it rather than
#: the whole thing — a document under `REPLAY_HEAD_CHARS` would be kept
#: entire and prove nothing about eliding.
HTML = (
    '<!DOCTYPE html><html><head><style>'
    '.node{fill:var(--canvas-accent);stroke:var(--canvas-border)}'
    '.label{font-size:12px;fill:var(--canvas-ink)}'
    '.edge{stroke:var(--canvas-muted);stroke-width:1.5}'
    '.panel{background:var(--canvas-surface);border-radius:8px}'
    '</style></head><body>'
    '<svg viewBox="0 0 200 80"><rect class="node" width="60" height="30"/>'
    '</svg><script>console.log("ready")</script></body></html>'
)

#: The part of `HTML` that lives past the replay head. Naming it keeps
#: the assertions honest if the head size ever changes.
HTML_TAIL = 'console.log("ready")'


def _canvas_block(
    html: str = HTML,
    block_id: str = 'toolu_1',
    width: object = None,
) -> dict:
    block_input: dict = {
        'title': 'Service topology',
        'summary': 'How the pieces talk to each other',
        'html': html,
    }
    if width is not None:
        block_input['width'] = width
    return {
        'type': 'tool_use',
        'id': block_id,
        'name': 'render_canvas',
        'input': block_input,
    }


def _append(
    persister: MessagePersister,
    blocks: list[dict],
    *,
    stop_reason: str = 'tool_use',
    output_tokens: int = 0,
) -> Message:
    return persister.append_assistant(
        blocks,
        stop_reason=stop_reason,
        input_tokens=0,
        output_tokens=output_tokens,
    )


class CanvasExtractionTests(TestCase):
    def setUp(self) -> None:
        self.user, self.convo, self.run = build_thread('ada@example.com')
        self.persister = MessagePersister(self.convo, self.run, self.user)

    def _append(self, blocks: list[dict]):
        return _append(self.persister, blocks)

    def test_should_move_the_document_out_of_content_blocks(self) -> None:
        """Only the opening stays, as the shape of a document rather
        than the document. Replaying the body on every turn is what the
        hoisting exists to stop."""
        message = self._append([_canvas_block()])
        message.refresh_from_db()
        kept = message.content_blocks[0]['input']['html']
        self.assertNotIn(HTML_TAIL, kept)
        self.assertLess(len(kept), len(HTML))
        self.assertTrue(kept.startswith('<!DOCTYPE html>'))

    def test_should_create_a_canvas_row_holding_the_document(self) -> None:
        message = self._append([_canvas_block()])
        canvas = MessageCanvas.objects.get(message=message)
        self.assertEqual(canvas.html, HTML)
        self.assertEqual(canvas.title, 'Service topology')
        self.assertEqual(canvas.byte_size, len(HTML))

    def test_should_leave_a_resolvable_canvas_id_on_the_block(self) -> None:
        message = self._append([_canvas_block()])
        message.refresh_from_db()
        canvas_id = message.content_blocks[0]['input']['canvas_id']
        self.assertTrue(
            MessageCanvas.objects.filter(pk=canvas_id, message=message).exists(),
        )

    def test_should_keep_the_card_fields_on_the_block(self) -> None:
        """Title and summary stay inline so the conversation payload can
        render the card without fetching every body."""
        message = self._append([_canvas_block()])
        message.refresh_from_db()
        block_input = message.content_blocks[0]['input']
        self.assertEqual(block_input['title'], 'Service topology')
        self.assertEqual(
            block_input['summary'], 'How the pieces talk to each other',
        )

    def test_should_pass_other_blocks_through_untouched(self) -> None:
        text = {'type': 'text', 'text': 'Here is how it fits together.'}
        message = self._append([text, _canvas_block()])
        message.refresh_from_db()
        self.assertEqual(message.content_blocks[0], text)

    def test_should_hoist_every_canvas_in_one_turn(self) -> None:
        message = self._append([
            _canvas_block(block_id='toolu_1'),
            _canvas_block(html=HTML + '<div>2</div>', block_id='toolu_2'),
        ])
        message.refresh_from_db()
        ids = {b['input']['canvas_id'] for b in message.content_blocks}
        self.assertEqual(len(ids), 2)
        self.assertEqual(MessageCanvas.objects.filter(message=message).count(), 2)

    def test_should_refuse_to_store_a_document_that_breaks_the_sandbox(
        self,
    ) -> None:
        bad = _canvas_block(
            html=HTML + '<script src="https://cdn.example.com/d3.js"></script>',
        )
        message = self._append([bad])
        message.refresh_from_db()
        block_input = message.content_blocks[0]['input']
        self.assertFalse(MessageCanvas.objects.filter(message=message).exists())
        self.assertIn('error', block_input)
        self.assertNotIn('html', block_input)

    def test_should_write_the_message_once(self) -> None:
        """The embedding signal is not guarded on `created`, so a
        patch-up save would enqueue a second refresh for the same row.
        Canvas ids are minted before the write to avoid it."""
        with patch.object(
            Message, 'save', autospec=True, side_effect=Message.save,
        ) as save:
            self._append([_canvas_block()])
        self.assertEqual(save.call_count, 1)

    def test_should_carry_the_declared_width_onto_the_row(self) -> None:
        """A phone mockup and a wide dashboard are not the same shape;
        the width the agent designed against has to survive."""
        message = self._append([_canvas_block(width=390)])
        canvas = MessageCanvas.objects.get(message=message)
        self.assertEqual(canvas.design_width, 390)

    def test_should_leave_the_width_on_the_block_for_the_client(self) -> None:
        message = self._append([_canvas_block(width=1400)])
        message.refresh_from_db()
        self.assertEqual(message.content_blocks[0]['input']['width'], 1400)

    def test_should_default_the_width_when_none_was_declared(self) -> None:
        message = self._append([_canvas_block()])
        canvas = MessageCanvas.objects.get(message=message)
        self.assertEqual(canvas.design_width, DEFAULT_CANVAS_WIDTH)

    def test_should_clamp_an_out_of_range_width(self) -> None:
        """The block is what the client reads its layout width from, so
        it must never carry a value the renderer has to defend against."""
        message = self._append([_canvas_block(width=99_999)])
        message.refresh_from_db()
        canvas = MessageCanvas.objects.get(message=message)
        self.assertEqual(canvas.design_width, MAX_CANVAS_WIDTH)
        self.assertEqual(
            message.content_blocks[0]['input']['width'], MAX_CANVAS_WIDTH,
        )

    def test_should_drop_a_model_invented_canvas_id(self) -> None:
        """Ids are minted here, never supplied. A refused block that
        kept the model's invented id would point the client at a row
        that does not exist."""
        block = _canvas_block(html='<p>x</p>')
        block['input']['canvas_id'] = 'ffffffff-ffff-ffff-ffff-ffffffffffff'
        message = self._append([block])
        message.refresh_from_db()
        block_input = message.content_blocks[0]['input']
        self.assertIn('error', block_input)
        self.assertNotIn('canvas_id', block_input)

    def test_should_name_truncation_when_the_turn_ran_out_of_room(self) -> None:
        """A canvas cut off mid-emission arrives with empty fields. Told
        "you forgot a title", the model rewrites the same oversized
        document and truncates again."""
        cut_off = {
            'type': 'tool_use',
            'id': 'toolu_cut',
            'name': 'render_canvas',
            'input': {'title': '', 'summary': ''},
        }
        message = _append(
            self.persister, [cut_off],
            stop_reason='max_tokens', output_tokens=8192,
        )
        message.refresh_from_db()
        error = message.content_blocks[0]['input']['error']
        self.assertIn('cut off', error)
        self.assertIn('smaller', error)

    def test_should_keep_the_ordinary_diagnosis_when_not_truncated(self) -> None:
        message = self._append([_canvas_block(html='<p>x</p>')])
        message.refresh_from_db()
        error = message.content_blocks[0]['input']['error']
        self.assertNotIn('cut off', error)

    def test_should_not_replay_the_document_to_the_model(self) -> None:
        self._append([_canvas_block()])
        history = HistorySerializer(self.convo, self.run).serialize(media=False)
        rendered = str(history)
        self.assertIn('Service topology', rendered)
        self.assertNotIn(HTML_TAIL, rendered)


class CanvasOncePerRunTests(TestCase):
    """One view per turn.

    The failure this prevents, from production: a model that decides its
    canvas did not land rewrites it from scratch and sends it again —
    nine documents in three minutes, all of them different, all of them
    already on the reader's screen. The reader asked for a view, not for
    four attempts at one, so the write refuses the repeat no matter what
    the model believes.
    """

    def setUp(self) -> None:
        self.user, self.convo, self.run = build_thread('once@example.com')
        self.persister = MessagePersister(self.convo, self.run, self.user)

    def test_should_render_the_first_canvas_of_a_run(self) -> None:
        message = _append(self.persister, [_canvas_block()])
        self.assertTrue(MessageCanvas.objects.filter(message=message).exists())

    def test_should_refuse_a_second_canvas_later_in_the_same_run(self) -> None:
        _append(self.persister, [_canvas_block()])
        message = _append(
            self.persister, [_canvas_block(block_id='toolu_2')],
        )
        message.refresh_from_db()
        self.assertFalse(MessageCanvas.objects.filter(message=message).exists())
        self.assertTrue(message.content_blocks[0]['input']['already_rendered'])

    def test_should_not_call_a_repeat_an_error(self) -> None:
        """The reader is not missing anything — the view they were
        promised is on screen. Telling the model a view failed is what
        starts the loop in the first place."""
        _append(self.persister, [_canvas_block()])
        message = _append(
            self.persister, [_canvas_block(block_id='toolu_2')],
        )
        message.refresh_from_db()
        self.assertNotIn('error', message.content_blocks[0]['input'])

    def test_should_keep_both_canvases_a_turn_sent_together(self) -> None:
        """Two views in one turn were decided before either result came
        back — a before/after pair, not a retry."""
        message = _append(self.persister, [
            _canvas_block(block_id='toolu_1'),
            _canvas_block(html=HTML + '<div>two</div>', block_id='toolu_2'),
        ])
        self.assertEqual(
            MessageCanvas.objects.filter(message=message).count(), 2,
        )

    def test_should_let_the_next_turn_render_again(self) -> None:
        """The reader asked again — a redraw, a second screen — and a
        run lives as long as the conversation, so "once per run" would
        refuse every view after the first for the rest of the thread."""
        _append(self.persister, [_canvas_block()])
        Message.objects.create(
            conversation=self.convo, role=MessageRole.USER,
            sender_user=self.user,
            content_blocks=[{'type': 'text', 'text': 'Now the settings page.'}],
        )

        message = _append(self.persister, [_canvas_block(block_id='toolu_2')])

        self.assertTrue(MessageCanvas.objects.filter(message=message).exists())

    def test_should_still_refuse_a_repeat_within_the_tool_loop(self) -> None:
        """Tool results between passes are this run's own rows, not a
        new turn."""
        _append(self.persister, [_canvas_block()])
        self.persister.append_tool_results([{
            'type': 'tool_result', 'tool_use_id': 'toolu_1', 'content': 'ok',
        }])

        message = _append(self.persister, [_canvas_block(block_id='toolu_2')])
        message.refresh_from_db()

        self.assertFalse(MessageCanvas.objects.filter(message=message).exists())
        self.assertTrue(message.content_blocks[0]['input']['already_rendered'])

    def test_should_let_a_later_run_render_again(self) -> None:
        """A new turn from the reader is a new question, and may want a
        new view."""
        _append(self.persister, [_canvas_block()])
        run = AgentRun.objects.create(
            conversation=self.convo, agent_slug=AgentSlug.LARS,
        )
        message = _append(
            MessagePersister(self.convo, run, self.user),
            [_canvas_block(block_id='toolu_3')],
        )
        self.assertTrue(MessageCanvas.objects.filter(message=message).exists())


class CanvasInterruptedResultTests(TestCase):
    """What a canvas call is told when its result was never written.

    A canvas is rendered while the assistant turn is written, so a
    missing result means the run stopped after it was on screen. The
    generic filler says the call did not complete, which the model reads
    as its own view having failed — and it renders the whole thing
    again.
    """

    def setUp(self) -> None:
        self.user, self.convo, self.run = build_thread('orphan@example.com')
        _append(
            MessagePersister(self.convo, self.run, self.user),
            [_canvas_block()],
        )

    def _replayed_results(self) -> list[str]:
        history = HistorySerializer(self.convo, self.run).serialize(media=False)
        return [
            str(b.get('content'))
            for entry in history for b in entry['content']
            if isinstance(b, dict) and b.get('type') == 'tool_result'
        ]

    def test_should_say_a_rendered_canvas_rendered(self) -> None:
        results = self._replayed_results()
        self.assertTrue(results)
        self.assertIn('on screen', results[0])
        self.assertNotIn('did not complete', results[0])

    def test_should_tell_it_not_to_render_again(self) -> None:
        self.assertIn('do not render it again', self._replayed_results()[0])

    def test_should_still_report_a_refused_canvas_as_refused(self) -> None:
        """Only a canvas that reached the screen is reported as having
        reached it."""
        user, convo, run = build_thread('orphan-bad@example.com')
        _append(
            MessagePersister(convo, run, user),
            [_canvas_block(html='<p>x</p>', block_id='toolu_bad')],
        )
        history = HistorySerializer(convo, run).serialize(media=False)
        results = [
            str(b.get('content'))
            for entry in history for b in entry['content']
            if isinstance(b, dict) and b.get('type') == 'tool_result'
        ]
        self.assertIn('too short', results[0])


class CanvasEndpointTests(TestCase):
    def setUp(self) -> None:
        self.owner, convo, run = build_thread('owner@example.com')
        self.stranger = CustomUser.objects.create_user(
            email='stranger@example.com', password='x', first_name='Bee',
        )
        message = _append(
            MessagePersister(convo, run, self.owner), [_canvas_block()],
        )
        self.canvas = MessageCanvas.objects.get(message=message)
        self.url = reverse(
            'ai-canvas-detail', kwargs={'canvas_id': self.canvas.id},
        )

    def _client(self, user: CustomUser | None) -> APIClient:
        client = APIClient()
        if user is not None:
            client.force_authenticate(user=user)
        return client

    def test_should_return_the_document_to_a_participant(self) -> None:
        response = self._client(self.owner).get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['html'], HTML)
        self.assertEqual(response.data['title'], 'Service topology')

    def test_should_hide_the_canvas_from_a_non_participant(self) -> None:
        """404 rather than 403 — whether the id exists is not theirs
        to learn."""
        response = self._client(self.stranger).get(self.url)
        self.assertEqual(response.status_code, 404)

    def test_should_require_authentication(self) -> None:
        response = self._client(None).get(self.url)
        self.assertIn(response.status_code, (401, 403))

    def test_should_never_serve_the_document_as_html(self) -> None:
        """A document response would give the canvas a real origin,
        which is exactly what the client sandbox denies it."""
        response = self._client(self.owner).get(self.url)
        self.assertNotIn('text/html', response['Content-Type'])
        self.assertEqual(response['X-Content-Type-Options'], 'nosniff')


class CanvasHistoryShapeTests(TestCase):
    """What a past canvas call looks like when replayed to the model.

    The stored block is shaped for the client — document hoisted out, a
    `canvas_id` in its place. Replayed verbatim it becomes a worked
    example of the model's own tool use in which `html` is absent and an
    id it never wrote is present, and the model copies it. Those copies
    fail validation and get retried, which is what made a single canvas
    render several times with failures in between.
    """

    def setUp(self) -> None:
        self.user, self.convo, self.run = build_thread('hist@example.com')
        self.persister = MessagePersister(self.convo, self.run, self.user)
        _append(self.persister, [_canvas_block()])

    def _replayed_canvas_input(self) -> dict:
        history = HistorySerializer(self.convo, self.run).serialize(media=False)
        for entry in history:
            for block in entry['content']:
                if (
                    isinstance(block, dict)
                    and block.get('name') == 'render_canvas'
                ):
                    return block['input']
        raise AssertionError('no render_canvas block in replayed history')

    def test_should_hide_the_canvas_id_from_the_model(self) -> None:
        """It means nothing to the model, and seeing one in its own past
        call is what teaches it to invent one."""
        self.assertNotIn('canvas_id', self._replayed_canvas_input())

    def test_should_keep_html_visibly_required(self) -> None:
        """Absent, it reads as an optional field the model can skip."""
        self.assertIn('html', self._replayed_canvas_input())

    def test_should_replay_the_documents_opening_not_its_body(self) -> None:
        """The model has to see a document here, not a note about one.

        A one-line stand-in was tried and read two ways, both wrong: as
        its own canvas having failed — so it apologised and rendered the
        same view three and four times — and as a worked example of a
        fifty-character `html`, which the validator then refused as too
        short. Its own opening lines cannot be read either way.
        """
        replayed = self._replayed_canvas_input()['html']
        self.assertTrue(replayed.startswith('<!DOCTYPE html>'))
        self.assertNotIn(HTML_TAIL, replayed)
        self.assertLess(len(replayed), len(HTML))

    def test_should_say_the_document_was_truncated_not_lost(self) -> None:
        """The difference between "the transcript cut this" and "this
        went missing" is the difference between carrying on and
        rendering the whole thing again."""
        replayed = self._replayed_canvas_input()['html']
        self.assertIn('rendered in full', replayed)
        self.assertIn('Do not send it again', replayed)

    def test_should_keep_the_fields_the_model_did_write(self) -> None:
        replayed = self._replayed_canvas_input()
        self.assertEqual(replayed['title'], 'Service topology')
        self.assertEqual(
            replayed['summary'], 'How the pieces talk to each other',
        )

    def test_should_not_invent_html_for_a_refused_canvas(self) -> None:
        """A refused block carries its correction instead; handing it a
        pretend document alongside would muddy the one signal it has."""
        # Its own thread: this class's setUp has already rendered a
        # canvas, and a second one in that run would be refused as a
        # repeat before it was ever validated — a different refusal
        # than the one under test.
        user, convo, run = build_thread('refused@example.com')
        _append(
            MessagePersister(convo, run, user),
            [_canvas_block(html='<p>x</p>', block_id='toolu_bad')],
        )
        history = HistorySerializer(convo, run).serialize(media=False)
        refused = [
            b['input']
            for e in history for b in e['content']
            if isinstance(b, dict)
            and b.get('name') == 'render_canvas'
            and 'error' in (b.get('input') or {})
        ]
        self.assertTrue(refused)
        self.assertNotIn('html', refused[0])
