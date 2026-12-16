"""What a run is handed to read and write its session."""
from __future__ import annotations

from unittest.mock import MagicMock

from django.test import SimpleTestCase

from services.developer.sessions.transcript_access import TranscriptAccess

SESSION = '0b1c2d3e-0000-4000-8000-000000000000'


class TranscriptAccessTests(SimpleTestCase):
    def setUp(self) -> None:
        self.store = MagicMock()
        self.bucket = MagicMock()
        self.bucket.configured.return_value = True
        self.bucket.read_url.side_effect = lambda key: f'https://bucket/read/{key}'
        self.bucket.write_url.side_effect = lambda key: f'https://bucket/write/{key}'
        self.access = TranscriptAccess(self.store, self.bucket)

    def test_should_hand_a_new_session_nothing_to_read(self) -> None:
        self.store.merged.return_value = None

        grant = self.access.grant(SESSION)

        self.assertEqual(grant['id'], SESSION)
        self.assertIsNone(grant['transcript'])

    def test_should_hand_a_started_session_the_merged_transcript_to_read(self) -> None:
        self.store.merged.return_value = 'agent-sessions/s/1-0.jsonl'

        self.assertEqual(self.access.grant(SESSION)['transcript'], 'https://bucket/read/agent-sessions/s/1-0.jsonl')

    def test_should_let_the_run_write_only_its_own_piece_of_the_session(self) -> None:
        self.store.merged.return_value = None

        upload = self.access.grant(SESSION)['upload']

        self.assertRegex(upload, rf'^https://bucket/write/agent-sessions/{SESSION}/\d{{20}}-1\.jsonl$')

    def test_should_keep_no_session_without_a_bucket(self) -> None:
        self.bucket.configured.return_value = False

        self.assertIsNone(self.access.grant(SESSION))
        self.store.merged.assert_not_called()
