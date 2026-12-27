"""`claude_code/` — the wire format, and falling back rather than
raising."""

from __future__ import annotations

import io
import json
import urllib.error
from pathlib import Path
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from services.developer.claude_code.client import ClaudeCode
from services.developer.claude_code.transport import SidecarTransport

WORKSPACE = Path('/workspace')
CLONE = WORKSPACE / 'abc-123'


def _transport() -> SidecarTransport:
    return SidecarTransport(url='http://sidecar', workspace=WORKSPACE)


class TransportPathTests(SimpleTestCase):
    """The sidecar resolves against its own root and refuses anything
    that escapes, so a directory crosses as a relative name."""

    def test_should_name_a_directory_from_the_workspace_root(self) -> None:
        self.assertEqual(_transport().relative(CLONE), 'abc-123')

    def test_should_refuse_a_directory_outside_the_workspace(self) -> None:
        self.assertIsNone(_transport().relative(Path('/etc')))

    def test_should_refuse_a_directory_that_climbs_out(self) -> None:
        self.assertIsNone(
            _transport().relative(WORKSPACE / 'abc' / '..' / '..' / 'etc'),
        )


class TransportDecodeTests(SimpleTestCase):
    def test_should_decode_one_event_per_line(self) -> None:
        self.assertEqual(
            SidecarTransport.decode(b'{"kind": "tool", "name": "Grep"}\n'),
            {'kind': 'tool', 'name': 'Grep'},
        )

    def test_should_skip_a_blank_line(self) -> None:
        self.assertIsNone(SidecarTransport.decode(b'\n'))

    def test_should_skip_a_line_that_is_not_json(self) -> None:
        self.assertIsNone(SidecarTransport.decode(b'not json\n'))

    def test_should_skip_json_that_is_not_an_event(self) -> None:
        self.assertIsNone(SidecarTransport.decode(b'[1, 2, 3]\n'))


class ClaudeCodeTests(SimpleTestCase):
    def setUp(self) -> None:
        self.agent = ClaudeCode(_transport())

    @staticmethod
    def _sent(urlopen) -> dict:
        return json.loads(urlopen.call_args.args[0].data)

    def test_should_send_the_directory_and_the_prompt(self) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(
                json.dumps({'ok': True, 'text': 'hi'}).encode(),
            )
            answer = self.agent.ask(cwd=CLONE, prompt='what?')

        self.assertEqual(answer, 'hi')
        self.assertEqual(self._sent(urlopen),
                         {'path': 'abc-123', 'prompt': 'what?'})

    def test_should_not_call_out_for_a_directory_it_cannot_name(
        self,
    ) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            answer = self.agent.ask(cwd=Path('/etc'), prompt='x')

        self.assertIsNone(answer)
        urlopen.assert_not_called()

    def test_should_fall_back_when_the_sidecar_refuses(self) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(
                json.dumps({'ok': False, 'reason': 'bad_path'}).encode(),
            )
            self.assertIsNone(self.agent.ask(cwd=CLONE, prompt='x'))

    def test_should_fall_back_when_the_sidecar_is_unreachable(self) -> None:
        with patch('urllib.request.urlopen',
                   side_effect=urllib.error.URLError('down')):
            self.assertIsNone(self.agent.ask(cwd=CLONE, prompt='x'))

    def test_should_fall_back_on_an_answer_that_is_not_json(self) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(b'<html>502</html>')
            self.assertIsNone(self.agent.ask(cwd=CLONE, prompt='x'))

    def test_should_treat_an_empty_answer_as_no_answer(self) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(
                json.dumps({'ok': True, 'text': '   '}).encode(),
            )
            self.assertIsNone(self.agent.ask(cwd=CLONE, prompt='x'))

    def test_should_send_a_schema_and_return_the_structured_answer(
        self,
    ) -> None:
        schema = {'type': 'object', 'properties': {'n': {'type': 'integer'}}}
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(json.dumps(
                {'ok': True, 'text': '{"n": 3}', 'structured': {'n': 3}},
            ).encode())
            answer = self.agent.ask_json(
                cwd=CLONE, prompt='count', schema=schema,
            )

        self.assertEqual(answer, {'n': 3})
        self.assertEqual(self._sent(urlopen)['schema'], schema)

    def test_should_omit_the_schema_when_none_was_asked_for(self) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(
                json.dumps({'ok': True, 'text': 'hi'}).encode(),
            )
            self.agent.ask(cwd=CLONE, prompt='x')

        self.assertNotIn('schema', self._sent(urlopen))

    def test_should_yield_each_event_of_a_watched_run(self) -> None:
        lines = (
            b'{"kind": "tool", "name": "Grep"}\n'
            b'\n'
            b'not json\n'
            b'{"kind": "done", "ok": true, "text": "found it"}\n'
        )
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(lines)
            events = list(self.agent.watch(cwd=CLONE, prompt='x'))

        self.assertEqual([e['kind'] for e in events], ['tool', 'done'])
        self.assertEqual(events[-1]['text'], 'found it')

    def test_should_send_the_grant_for_the_session_it_carries_on(self) -> None:
        session = MagicMock()
        session.handoff.return_value = {'id': 's', 'transcript': None, 'upload': 'https://bucket/write'}
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(b'{"kind": "done", "ok": true}\n')
            list(self.agent.watch(cwd=CLONE, prompt='x', session=session))

        self.assertEqual(self._sent(urlopen)['agent_session'], session.handoff.return_value)

    def test_should_send_a_sandboxs_agent_its_token(self) -> None:
        agent = ClaudeCode(SidecarTransport(url='http://bsx', workspace=WORKSPACE, token='t' * 64))
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(b'{"kind": "done", "ok": true}\n')
            list(agent.watch(cwd=CLONE, prompt='x'))

        self.assertEqual(urlopen.call_args.args[0].get_header('Authorization'), 'Bearer ' + 't' * 64)

    def test_should_send_the_shared_sidecar_no_token(self) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(b'{"kind": "done", "ok": true}\n')
            list(self.agent.watch(cwd=CLONE, prompt='x'))

        self.assertIsNone(urlopen.call_args.args[0].get_header('Authorization'))

    def test_should_send_the_shared_sidecar_no_model_address(self) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(b'{"kind": "done", "ok": true}\n')
            list(self.agent.watch(cwd=CLONE, prompt='x'))

        self.assertNotIn('model', self._sent(urlopen))

    def test_should_send_no_session_when_there_is_no_bucket_to_keep_it(self) -> None:
        session = MagicMock()
        session.handoff.return_value = None
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(b'{"kind": "done", "ok": true}\n')
            list(self.agent.watch(cwd=CLONE, prompt='x', session=session))

        self.assertNotIn('agent_session', self._sent(urlopen))

    def test_should_yield_nothing_for_a_directory_it_cannot_name(
        self,
    ) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            events = list(self.agent.watch(cwd=Path('/etc'), prompt='x'))

        self.assertEqual(events, [])
        urlopen.assert_not_called()

    def test_should_ask_a_find_as_a_question_about_the_code(self) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(
                json.dumps({'ok': True, 'text': 'yes'}).encode(),
            )
            self.agent.find(cwd=CLONE, what='is there auth middleware?')

        prompt = self._sent(urlopen)['prompt']
        self.assertIn('is there auth middleware?', prompt)
        self.assertIn('Cite the files and line numbers', prompt)


class TruncatedRunTests(SimpleTestCase):
    """A run that spent its turn budget.

    It is not a failure of the sidecar: the agent worked, produced
    something, and cost money. What used to happen is that the SDK's
    non-zero exit surfaced as a 500, the transport turned that into
    `None`, and the client returned before metering — so the run
    vanished, and its bill with it.
    """

    def setUp(self) -> None:
        self.agent = ClaudeCode(_transport())

    @staticmethod
    def _payload(**over) -> bytes:
        return json.dumps({
            'ok': True,
            'text': 'I had got as far as the selectors.',
            'structured': None,
            'usage': [{'model': 'deepseek-v4-pro', 'input_tokens': 900,
                       'output_tokens': 120}],
            'cost_usd': 1.167,
            'stopped': 'max_turns',
            **over,
        }).encode()

    def test_should_return_the_partial_answer(self) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(self._payload())
            answer = self.agent.ask(cwd=CLONE, prompt='review this')

        self.assertEqual(answer, 'I had got as far as the selectors.')

    def test_should_answer_nothing_structured_when_it_never_got_there(
        self,
    ) -> None:
        """The schema output is the last thing a run produces, so a
        truncated one has none — and a caller waiting on findings
        should get nothing rather than half of them."""
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(self._payload())
            self.assertIsNone(self.agent.ask_json(
                cwd=CLONE, prompt='review this', schema={'type': 'object'},
            ))

    def test_should_still_bill_it(self) -> None:
        """The whole point. A run that reached the ceiling has already
        spent whatever it spent."""
        agent = ClaudeCode(_transport())
        with patch('urllib.request.urlopen') as urlopen, \
                patch('apps.ai.framework.models.AgentUsage.settle') as settle:
            urlopen.return_value = io.BytesIO(self._payload())
            agent.ask(cwd=CLONE, prompt='review this', usage_scope=object())

        settle.assert_called_once()
        self.assertEqual(settle.call_args.args[0]['model'], 'deepseek-v4-pro')

    def test_should_say_in_the_log_that_it_was_cut_short(self) -> None:
        """`ask_json` returns `None` for a truncated run and for a
        sidecar that is down. Only the log tells the two apart."""
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(self._payload())
            with self.assertLogs(
                'services.developer.claude_code.client', level='WARNING',
            ) as logs:
                self.agent.ask(cwd=CLONE, prompt='x')

        self.assertTrue(any('max_turns' in line for line in logs.output))

    def test_should_stay_quiet_for_a_run_that_finished(self) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(self._payload(stopped=None))
            with self.assertNoLogs(
                'services.developer.claude_code.client', level='WARNING',
            ):
                self.agent.ask(cwd=CLONE, prompt='x')


class GatedRunTests(SimpleTestCase):
    """A sandbox's agent reaches the model through the gate, a lease per
    run, and is billed from what the gate counted, never from the sidecar."""

    def setUp(self) -> None:
        self.lease = MagicMock(url='http://backend/model-gate', token='grant-t')
        self.access = MagicMock()
        self.access.open.return_value = self.lease
        self.agent = ClaudeCode(_transport(), model_access=self.access)
        self.scope = MagicMock()

    @staticmethod
    def _sent(urlopen) -> dict:
        return json.loads(urlopen.call_args.args[0].data)

    def test_should_open_a_lease_for_the_run_and_close_it_after(self) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(b'{"kind": "done", "ok": true}\n')
            list(self.agent.watch(cwd=CLONE, prompt='x', usage_scope=self.scope, usage_kind='code_review'))

        self.access.open.assert_called_once_with(scope=self.scope, kind='code_review')
        self.assertEqual(self._sent(urlopen)['model'], {'url': 'http://backend/model-gate', 'token': 'grant-t'})
        self.access.close.assert_called_once_with(self.lease)

    def test_should_close_the_lease_of_a_blocking_run_too(self) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(json.dumps({'ok': True, 'text': 'hi'}).encode())
            self.agent.ask(cwd=CLONE, prompt='x', usage_scope=self.scope)

        self.assertEqual(self._sent(urlopen)['model']['token'], 'grant-t')
        self.access.close.assert_called_once_with(self.lease)

    def test_should_close_the_lease_when_the_run_is_cut_short(self) -> None:
        with patch('urllib.request.urlopen') as urlopen:
            urlopen.return_value = io.BytesIO(b'{"kind": "tool"}\n{"kind": "done", "ok": true}\n')
            stream = self.agent.watch(cwd=CLONE, prompt='x', usage_scope=self.scope)
            next(stream)
            stream.close()

        self.access.close.assert_called_once()

    def test_should_bill_each_reply_of_a_session_as_it_ends(self) -> None:
        reply = {'kind': 'reply_end', 'usage': []}
        body = b''.join(json.dumps(event).encode() + b'\n' for event in (reply, reply, {'kind': 'done', 'ok': True}))
        with patch('urllib.request.urlopen', return_value=io.BytesIO(body)):
            list(self.agent.watch(cwd=CLONE, prompt='x', persistent=True, usage_scope=self.scope))

        self.assertEqual(self.access.settle.call_args_list, [((self.lease,),), ((self.lease,),)])
        self.access.close.assert_called_once_with(self.lease)

    def test_should_not_bill_what_the_sidecar_reported(self) -> None:
        done = {'kind': 'done', 'ok': True, 'usage': [{'model': 'm', 'input_tokens': 5, 'output_tokens': 5}]}
        with patch('urllib.request.urlopen') as urlopen, \
                patch('apps.ai.framework.models.AgentUsage.settle') as settle:
            urlopen.return_value = io.BytesIO((json.dumps(done) + '\n').encode())
            list(self.agent.watch(cwd=CLONE, prompt='x', usage_scope=self.scope))

        settle.assert_not_called()


class CutOffTests(SimpleTestCase):
    """The client answers None, or yields what it had, rather than raising."""

    def test_should_keep_what_arrived_when_the_stream_is_cut_off(self) -> None:
        import http.client

        class Cut(io.BytesIO):
            def __iter__(self):
                yield b'{"kind": "tool", "name": "Read"}\n'
                raise http.client.IncompleteRead(b'')

        agent = ClaudeCode(_transport())
        with patch('urllib.request.urlopen', return_value=Cut()):
            events = list(agent.watch(cwd=CLONE, prompt='x'))

        self.assertEqual([event['kind'] for event in events], ['tool'])

    def test_should_not_start_a_run_it_could_not_give_a_way_to_the_model(self) -> None:
        access = MagicMock()
        access.open.side_effect = RuntimeError('database gone')
        agent = ClaudeCode(_transport(), model_access=access)

        with patch('urllib.request.urlopen') as urlopen:
            self.assertEqual(list(agent.watch(cwd=CLONE, prompt='x')), [])
            self.assertIsNone(agent.ask(cwd=CLONE, prompt='x'))

        urlopen.assert_not_called()
        access.close.assert_not_called()



class PersistentBillingTests(SimpleTestCase):
    """A chat session pays for each reply as it ends, and never twice."""

    def _watch(self, *events):
        agent = ClaudeCode(_transport())
        body = b''.join(json.dumps(event).encode() + b'\n' for event in events)
        with patch('urllib.request.urlopen', return_value=io.BytesIO(body)), \
                patch.object(ClaudeCode, '_record') as record:
            list(agent.watch(cwd=CLONE, prompt='x', persistent=True))
        return [call.args[0] for call in record.call_args_list]

    def test_should_bill_each_reply_as_it_ends(self) -> None:
        one = {'kind': 'reply_end', 'usage': [{'model': 'm', 'input_tokens': 10}]}
        two = {'kind': 'reply_end', 'usage': [{'model': 'm', 'input_tokens': 20}]}

        billed = self._watch(one, two, {'kind': 'done', 'ok': True, 'usage': []})

        self.assertEqual(billed, [one, two])

    def test_should_bill_a_reply_cut_short_for_what_it_used_so_far(self) -> None:
        one = {'kind': 'reply_end', 'usage': [{'model': 'm', 'input_tokens': 10}]}
        partial = {'kind': 'usage', 'usage': [{'model': 'm', 'input_tokens': 4}]}

        billed = self._watch(one, partial, {'kind': 'done', 'ok': False})

        self.assertEqual(billed, [one, partial])

    def test_should_not_bill_the_sessions_ending_again(self) -> None:
        one = {'kind': 'reply_end', 'usage': [{'model': 'm', 'input_tokens': 10}]}

        billed = self._watch(one, {'kind': 'done', 'ok': True, 'usage': [{'model': 'm', 'input_tokens': 10}]})

        self.assertEqual(billed, [one])


class WorkingStyleBodyTests(SimpleTestCase):
    """The developer's working style goes with the run, for the session's configuration."""

    def _sent(self, **kwargs) -> dict:
        agent = ClaudeCode(_transport())
        with patch('urllib.request.urlopen', return_value=io.BytesIO(b'')) as urlopen:
            list(agent.watch(cwd=CLONE, prompt='x', persistent=True, **kwargs))
        return json.loads(urlopen.call_args.args[0].data)

    def test_should_send_the_developers_working_style(self) -> None:
        self.assertEqual(self._sent(working_style='teach')['working_style'], 'teach')

    def test_should_send_none_when_there_is_none(self) -> None:
        self.assertNotIn('working_style', self._sent())

    def test_should_say_when_nobody_reads_the_chat(self) -> None:
        self.assertIs(self._sent(unattended=True)['unattended'], True)
        self.assertNotIn('unattended', self._sent())
