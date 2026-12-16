"""A message for a running session, passed in."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from services.claude_code.server.handler import ClaudeCodeHandler
from services.claude_code.server.sessions import Sessions


class SessionInputTests(SimpleTestCase):
    def setUp(self) -> None:
        self.session = mock.Mock(cwd=None)
        self.session.put.return_value = True
        sessions = mock.patch.object(Sessions, 'get', return_value=self.session)
        sessions.start()
        self.addCleanup(sessions.stop)

    def _send(self, payload: dict) -> list:
        handler = object.__new__(ClaudeCodeHandler)
        sent: list = []
        handler._body = lambda: payload
        handler._send = lambda status, body: sent.append((status, body))
        handler._input()
        return sent

    def test_should_pass_the_message_into_the_session(self) -> None:
        sent = self._send({'session': 's-1', 'text': 'open the PR'})

        self.assertEqual(sent, [(202, {'ok': True})])
        self.session.put.assert_called_once()
