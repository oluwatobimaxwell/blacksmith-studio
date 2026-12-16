"""The session grant a run's payload carries."""
from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.session_grant import SessionGrant

GRANT = {
    'id': '0b1c2d3e-0000-4000-8000-000000000000',
    'transcript': 'https://bucket/read',
    'upload': 'https://bucket/write',
}


class SessionGrantTests(SimpleTestCase):
    def test_should_read_a_grant_for_a_started_session(self) -> None:
        grant = SessionGrant.parse(GRANT)

        self.assertEqual(grant, SessionGrant(id=GRANT['id'], transcript_url=GRANT['transcript'], upload_url=GRANT['upload']))

    def test_should_read_a_grant_for_a_session_not_yet_started(self) -> None:
        self.assertIsNone(SessionGrant.parse({**GRANT, 'transcript': None}).transcript_url)

    def test_should_refuse_anything_that_is_not_a_grant(self) -> None:
        for value in (
            'nope',
            {**GRANT, 'id': '../../etc'},
            {**GRANT, 'upload': None},
            {**GRANT, 'upload': 'file:///etc/passwd'},
            {**GRANT, 'transcript': 7},
        ):
            with self.subTest(value=value):
                self.assertIsNone(SessionGrant.parse(value))
