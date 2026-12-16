"""The session a teammate keeps on a ticket."""
from __future__ import annotations

import uuid
from types import SimpleNamespace
from unittest.mock import MagicMock

from django.test import SimpleTestCase

from services.developer.sessions.agent_session import AgentSession


class AgentSessionTests(SimpleTestCase):
    def test_should_name_the_same_session_for_the_same_teammate_and_ticket(self) -> None:
        self.assertEqual(AgentSession.of(7, 'tunde'), AgentSession.of(7, 'tunde'))
        uuid.UUID(AgentSession.of(7, 'tunde').id)

    def test_should_name_a_different_session_on_another_ticket_or_for_another_teammate(self) -> None:
        self.assertNotEqual(AgentSession.of(7, 'tunde'), AgentSession.of(8, 'tunde'))
        self.assertNotEqual(AgentSession.of(7, 'tunde'), AgentSession.of(7, 'maya'))

    def test_should_have_no_session_off_a_teammates_run(self) -> None:
        self.assertIsNone(AgentSession.for_run(None))
        self.assertIsNone(AgentSession.for_run(SimpleNamespace(task_id=7, agent_slug='')))

    def test_should_hand_the_sidecar_a_grant_for_its_own_session(self) -> None:
        access = MagicMock()
        session = AgentSession.of(7, 'tunde')

        handoff = session.handoff(access)

        access.grant.assert_called_once_with(session.id)
        self.assertIs(handoff, access.grant.return_value)
