"""The agent's app tools: each one address under the grant, never raising."""

from __future__ import annotations

import io
import json
import urllib.error
from unittest import mock

from django.test import SimpleTestCase

from services.claude_code.server.app_tools import AppTools

BASE = 'http://backend:8000/git-gate/tok/agent'


class _Answer(io.BytesIO):
    """A response with its status and headers, as `urlopen` gives one."""

    def __init__(self, text: bytes, status: int = 200, headers: dict | None = None) -> None:
        super().__init__(text)
        self.status = status
        self.headers = headers or {}


class AppToolsTests(SimpleTestCase):
    LISTED = {'tools': [
        {'name': 'ci_report', 'description': 'Read the CI checks.', 'input_schema': {'type': 'object', 'properties': {}}},
        {'name': 'add_task', 'description': 'Add a ticket.', 'input_schema': {'type': 'object', 'properties': {'title': {'type': 'string'}}}},
    ]}

    def _loaded(self) -> AppTools:
        with mock.patch('urllib.request.urlopen', return_value=io.BytesIO(json.dumps(self.LISTED).encode())) as urlopen:
            tools = AppTools(BASE).load()
        self.assertEqual(urlopen.call_args.args[0].full_url, f'{BASE}/tools')
        return tools

    def test_should_offer_the_tools_the_app_lists_as_the_allow_list_names_them(self) -> None:
        self.assertEqual(self._loaded().allowed(), ('mcp__blacksmith__ci_report', 'mcp__blacksmith__add_task'))

    def test_should_call_a_tool_by_its_name_with_what_the_agent_gave(self) -> None:
        with mock.patch('urllib.request.urlopen', return_value=io.BytesIO(b'Added LND-4.')) as urlopen:
            text = self._loaded().call('add_task', {'title': 'Log out'})

        request = urlopen.call_args.args[0]
        self.assertEqual((text, request.full_url, request.get_method()), ('Added LND-4.', f'{BASE}/tools/add_task', 'POST'))
        self.assertEqual(json.loads(request.data), {'title': 'Log out'})

    def test_should_pass_on_what_the_app_said_when_it_refused(self) -> None:
        refused = urllib.error.HTTPError(f'{BASE}/tools/review', 409, 'conflict', {}, io.BytesIO(b'No pull request is open yet.'))
        with mock.patch('urllib.request.urlopen', side_effect=refused):
            self.assertEqual(AppTools(BASE).call('post_review', {'body': 'x'}), 'No pull request is open yet.')

    def test_should_say_so_rather_than_raise_when_the_app_is_out_of_reach(self) -> None:
        with mock.patch('urllib.request.urlopen', side_effect=urllib.error.URLError('down')):
            self.assertIn("couldn't reach the app", AppTools(BASE).call('ci_report'))

    def test_should_start_without_tools_when_the_app_cannot_list_them(self) -> None:
        with mock.patch('urllib.request.urlopen', side_effect=urllib.error.URLError('down')):
            tools = AppTools(BASE).load()

        self.assertEqual(tools.allowed(), ())

    def test_should_wait_for_the_answer_a_202_says_is_still_to_come(self) -> None:
        answers = [
            _Answer(b'Waiting for the developer.', 202, {'Location': '/git-gate/tok/agent/tools/run_on_server/waiting/c1'}),
            _Answer(b'The command is waiting.', 202),
            _Answer(b'Exit code 0.\nweb-1  running'),
        ]
        with mock.patch('urllib.request.urlopen', side_effect=answers) as urlopen, mock.patch('time.sleep'):
            text = AppTools(BASE).call('run_on_server', {'command': 'docker compose ps', 'why': 'Check.'})

        self.assertEqual(text, 'Exit code 0.\nweb-1  running')
        self.assertEqual(urlopen.call_args.args[0].full_url, f'{BASE}/tools/run_on_server/waiting/c1')

    def test_should_stop_waiting_after_a_while_and_say_so(self) -> None:
        clock = iter(range(0, 10_000, 1000))
        waiting = [_Answer(b'Waiting.', 202, {'Location': '/git-gate/tok/agent/tools/run_on_server/waiting/c1'})] + [_Answer(b'Still.', 202) for _ in range(5)]
        with (
            mock.patch('urllib.request.urlopen', side_effect=waiting),
            mock.patch('time.sleep'),
            mock.patch('time.monotonic', side_effect=lambda: next(clock)),
        ):
            text = AppTools(BASE).call('run_on_server', {'command': 'df -h', 'why': 'Disk.'})

        self.assertIn('got no answer in time', text)
