"""What somebody says to a running agent, passed into its session."""

from __future__ import annotations

import io
import json
import urllib.error
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from services.developer.claude_code import InboxAnswer, InboxMessage, SentFile
from services.developer.claude_code.transport import SILENT_LIMIT_SECONDS, SidecarTransport

CWD = Path('/workspace/p-1/tree')


class FakeInbox:
    def __init__(self, *messages: tuple, opening: list[SentFile] | None = None) -> None:
        self._messages = [InboxMessage(*m) for m in messages]
        self._opening = opening or []
        self.arrived: list[str] = []
        self._answers: list[InboxAnswer] = []
        self.handed_over: list[str] = []

    def waiting(self) -> list[InboxMessage]:
        return [m for m in self._messages if m.id not in self.arrived]

    def opening_files(self) -> list[SentFile]:
        return self._opening

    def delivered(self, message_id: str) -> None:
        self.arrived.append(message_id)

    def answers(self) -> list[InboxAnswer]:
        return [a for a in self._answers if a.question not in self.handed_over]

    def answer_handed_over(self, question: str) -> None:
        self.handed_over.append(question)

    def take_interrupt(self) -> bool:
        return False

    def take_end(self) -> bool:
        return False


def _lines(*events: dict) -> io.BytesIO:
    return io.BytesIO(b''.join(json.dumps(e).encode() + b'\n' for e in events))


class TransportInboxTests(SimpleTestCase):
    def _stream(self, inbox, *events, input_reply=None):
        transport = SidecarTransport(url='http://sidecar', workspace=Path('/workspace'))
        calls = []

        def urlopen(request, timeout=None):
            calls.append((request.full_url, json.loads(request.data)))
            if request.full_url.endswith('/run/input'):
                if isinstance(input_reply, Exception):
                    raise input_reply
                return io.BytesIO(b'{"ok": true}')
            return _lines(*events)

        with patch('urllib.request.urlopen', side_effect=urlopen):
            out = list(transport.stream(cwd=CWD, prompt='go', write=True, inbox=inbox))
        return out, calls

    def test_should_ask_for_a_session_that_can_be_written_to(self) -> None:
        _, calls = self._stream(FakeInbox(), {'kind': 'done', 'ok': True})

        self.assertTrue(calls[0][1]['interactive'])

    def test_should_pass_what_is_waiting_into_the_session(self) -> None:
        inbox = FakeInbox(('m1', 'Keep it in the router.'))

        out, calls = self._stream(inbox, {'kind': 'session', 'id': 's-1'}, {'kind': 'text', 'text': 'ok'})

        self.assertEqual(calls[1], ('http://sidecar/run/input', {'session': 's-1', 'text': 'Keep it in the router.', 'said': 'Keep it in the router.'}))
        self.assertEqual(inbox.arrived, ['m1'])
        self.assertEqual([e['kind'] for e in out], ['text'])

    def test_should_hand_an_answer_to_the_question_waiting_on_it(self) -> None:
        inbox = FakeInbox()
        inbox._answers = [InboxAnswer('q-1', {'answers': {'Which?': 'A'}, 'annotations': {}})]

        _, calls = self._stream(inbox, {'kind': 'session', 'id': 's-1'}, {'kind': 'tool', 'id': 'q-1', 'ask': {}})

        self.assertIn(
            ('http://sidecar/run/answer', {'session': 's-1', 'question': 'q-1', 'answers': {'Which?': 'A'}, 'annotations': {}}),
            calls,
        )
        self.assertEqual(inbox.handed_over, ['q-1'])

    def test_should_send_the_files_that_came_with_a_message(self) -> None:
        inbox = FakeInbox(('m1', 'See this.', (SentFile('shot.png', 'https://b/shot'),)))

        _, calls = self._stream(inbox, {'kind': 'session', 'id': 's-1'})

        self.assertEqual(calls[1][1]['files'], [{'name': 'shot.png', 'url': 'https://b/shot', 'link': ''}])

    def test_should_open_the_session_with_the_first_messages_files(self) -> None:
        inbox = FakeInbox(opening=[SentFile('spec.pdf', 'https://b/spec')])

        _, calls = self._stream(inbox, {'kind': 'done', 'ok': True})

        self.assertEqual(calls[0][1]['files'], [{'name': 'spec.pdf', 'url': 'https://b/spec', 'link': ''}])

    def test_should_leave_a_message_waiting_when_the_session_has_closed(self) -> None:
        inbox = FakeInbox(('m1', 'Too late'))
        closed = urllib.error.HTTPError('http://sidecar/run/input', 409, 'closed', {}, io.BytesIO(b'{"reason":"closed"}'))

        self._stream(inbox, {'kind': 'session', 'id': 's-1'}, input_reply=closed)

        self.assertEqual(inbox.arrived, [])

    def test_should_not_ask_for_input_without_an_inbox(self) -> None:
        transport = SidecarTransport(url='http://sidecar', workspace=Path('/workspace'))

        with patch('urllib.request.urlopen', return_value=_lines({'kind': 'done'})) as urlopen:
            list(transport.stream(cwd=CWD, prompt='go'))

        self.assertNotIn('interactive', json.loads(urlopen.call_args.args[0].data))


class ControlledInbox(FakeInbox):
    def __init__(self, *messages, interrupt: bool = False, end: bool = False) -> None:
        super().__init__(*messages)
        self._interrupt = interrupt
        self._end = end

    def take_interrupt(self) -> bool:
        asked, self._interrupt = self._interrupt, False
        return asked

    def take_end(self) -> bool:
        asked, self._end = self._end, False
        return asked


class PersistentTransportTests(SimpleTestCase):
    def _stream(self, inbox, *events, persistent=True):
        transport = SidecarTransport(url='http://sidecar', workspace=Path('/workspace'))
        calls = []

        def urlopen(request, timeout=None):
            calls.append((request.full_url, json.loads(request.data)))
            if request.full_url.endswith(('/run/input', '/run/interrupt', '/run/end')):
                return io.BytesIO(b'{"ok": true}')
            return _lines(*events)

        with patch('urllib.request.urlopen', side_effect=urlopen):
            out = list(transport.stream(cwd=CWD, prompt='go', write=True, inbox=inbox, persistent=persistent))
        return out, calls

    def test_should_stop_the_reply_of_a_session_that_is_not_persistent_when_asked_to_end(self) -> None:
        _, calls = self._stream(ControlledInbox(end=True), {'kind': 'session', 'id': 's-1'}, persistent=False)

        self.assertEqual([url for url, _ in calls[1:]], ['http://sidecar/run/interrupt', 'http://sidecar/run/end'])

    def test_should_ask_for_a_session_that_stays_open(self) -> None:
        _, calls = self._stream(ControlledInbox(), {'kind': 'done', 'ok': True})

        self.assertTrue(calls[0][1]['persistent'])

    def test_should_pass_a_message_on_while_the_session_waits_and_keep_heartbeats_to_itself(self) -> None:
        inbox = ControlledInbox(('m1', 'Now add a test.'))

        out, calls = self._stream(inbox, {'kind': 'session', 'id': 's-1'}, {'kind': 'ready'}, {'kind': 'heartbeat'})

        self.assertIn(('http://sidecar/run/input', {'session': 's-1', 'text': 'Now add a test.', 'said': 'Now add a test.'}), calls)
        self.assertEqual([e['kind'] for e in out], ['ready'])

    def test_should_stop_the_reply_when_asked(self) -> None:
        _, calls = self._stream(ControlledInbox(interrupt=True), {'kind': 'session', 'id': 's-1'}, {'kind': 'heartbeat'})

        self.assertEqual([url for url, _ in calls[1:]], ['http://sidecar/run/interrupt'])

    def test_should_stop_the_reply_and_end_the_session_when_asked_to_end(self) -> None:
        _, calls = self._stream(ControlledInbox(end=True), {'kind': 'session', 'id': 's-1'})

        self.assertEqual([url for url, _ in calls[1:]], ['http://sidecar/run/interrupt', 'http://sidecar/run/end'])

    def test_should_tell_the_session_to_end_once_however_many_events_follow(self) -> None:
        _, calls = self._stream(
            ControlledInbox(end=True), {'kind': 'session', 'id': 's-1'}, {'kind': 'heartbeat'}, {'kind': 'text', 'text': 'x'},
        )

        self.assertEqual([url for url, _ in calls[1:]], ['http://sidecar/run/interrupt', 'http://sidecar/run/end'])


class _Silent:
    """A stream that sends `lines` and then nothing at all, as a sidecar that has stopped."""

    def __init__(self, *events: dict) -> None:
        self._lines = [json.dumps(e).encode() + b'\n' for e in events]
        self.fp = SimpleNamespace(raw=SimpleNamespace(_sock=MagicMock()))

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def __iter__(self):
        yield from self._lines
        raise TimeoutError('timed out')


class SilentSessionTests(SimpleTestCase):
    def _stream(self, response):
        transport = SidecarTransport(url='http://sidecar', workspace=Path('/workspace'))

        def urlopen(request, timeout=None):
            if request.full_url.endswith(('/run/input', '/run/interrupt', '/run/end')):
                return io.BytesIO(b'{"ok": true}')
            return response

        with patch('urllib.request.urlopen', side_effect=urlopen):
            return list(transport.stream(cwd=CWD, prompt='go', write=True, inbox=ControlledInbox(), persistent=True))

    def test_should_take_a_session_that_promised_to_beat_and_went_silent_for_stopped(self) -> None:
        response = _Silent({'kind': 'session', 'id': 's-1'}, {'kind': 'heartbeat', 'every': 2.0})

        out = self._stream(response)

        self.assertEqual(out, [{'kind': 'unresponsive'}])
        response.fp.raw._sock.settimeout.assert_called_once_with(SILENT_LIMIT_SECONDS)

    def test_should_wait_on_a_sidecar_too_old_to_promise(self) -> None:
        response = _Silent({'kind': 'session', 'id': 's-1'}, {'kind': 'heartbeat'})

        out = self._stream(response)

        self.assertEqual(out, [])
        response.fp.raw._sock.settimeout.assert_not_called()


class WaitingCallsTests(SimpleTestCase):
    def test_should_look_for_answers_only_while_a_question_or_a_plan_waits(self) -> None:
        from services.developer.claude_code.waiting_calls import WaitingCalls

        waiting = WaitingCalls()
        waiting.see({'kind': 'tool', 'id': 'r-1', 'name': 'Read'})
        idle = bool(waiting)
        waiting.see({'kind': 'tool', 'id': 'p-1', 'plan': {'plan': 'x'}})
        open_ = bool(waiting)
        waiting.see({'kind': 'answered', 'id': 'p-1', 'approved': True})

        self.assertEqual((idle, open_, bool(waiting)), (False, True, False))


class WaitingCallsTests(SimpleTestCase):
    def test_should_look_for_answers_only_while_a_question_or_a_plan_waits(self) -> None:
        from services.developer.claude_code.waiting_calls import WaitingCalls

        waiting = WaitingCalls()
        waiting.see({'kind': 'tool', 'id': 'r-1', 'name': 'Read'})
        idle = bool(waiting)
        waiting.see({'kind': 'tool', 'id': 'p-1', 'plan': {'plan': 'x'}})
        open_ = bool(waiting)
        waiting.see({'kind': 'answered', 'id': 'p-1', 'approved': True})

        self.assertEqual((idle, open_, bool(waiting)), (False, True, False))
