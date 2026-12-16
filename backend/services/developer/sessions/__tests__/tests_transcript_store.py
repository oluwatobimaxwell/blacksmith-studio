"""A session's transcript, one piece per run, merged before the next."""
from __future__ import annotations

import json
import tempfile

from django.core.files.base import ContentFile
from django.core.files.storage import FileSystemStorage
from django.test import SimpleTestCase

from services.developer.sessions.transcript_store import PREFIX, TranscriptStore

SESSION = '0b1c2d3e-0000-4000-8000-000000000000'


class TranscriptStoreTests(SimpleTestCase):
    def setUp(self) -> None:
        self.storage = FileSystemStorage(location=tempfile.mkdtemp())
        self.store = TranscriptStore(self.storage)

    def _run_wrote(self, stamp: str, *entries: dict) -> None:
        body = ''.join(json.dumps(entry) + '\n' for entry in entries).encode()
        self.storage.save(TranscriptStore.run_piece(SESSION, stamp), ContentFile(body))

    def _read(self, key: str) -> list[dict]:
        with self.storage.open(key) as handle:
            return [json.loads(line) for line in handle.read().splitlines()]

    def _pieces(self) -> list[str]:
        return sorted(self.storage.listdir(f'{PREFIX}/{SESSION}')[1])

    def test_should_say_whether_a_session_was_kept(self) -> None:
        self.assertFalse(self.store.exists(SESSION))

        self._run_wrote('1', {'type': 'user', 'uuid': 'a'})

        self.assertTrue(self.store.exists(SESSION))

    def test_should_have_nothing_to_read_for_a_session_never_written(self) -> None:
        self.assertIsNone(self.store.merged(SESSION, '3'))

    def test_should_read_a_single_piece_as_it_is(self) -> None:
        self._run_wrote('1', {'type': 'user', 'uuid': 'a'})

        self.assertEqual(self.store.merged(SESSION, '3'), TranscriptStore.run_piece(SESSION, '1'))

    def test_should_merge_every_run_into_one_in_the_order_they_ran(self) -> None:
        self._run_wrote('1', {'type': 'user', 'uuid': 'a'})
        self._run_wrote('2', {'type': 'user', 'uuid': 'b'})

        key = self.store.merged(SESSION, '3')

        self.assertEqual([entry['uuid'] for entry in self._read(key)], ['a', 'b'])
        self.assertEqual(self._pieces(), ['3-0.jsonl'])

    def test_should_sort_the_next_run_after_the_merge_it_starts_from(self) -> None:
        self.assertLess('3-0.jsonl', TranscriptStore.run_piece(SESSION, '3').rsplit('/', 1)[-1])

    def test_should_drop_repeats_but_keep_entries_without_an_id(self) -> None:
        self._run_wrote('1', {'type': 'user', 'uuid': 'a'}, {'type': 'title'})
        self._run_wrote('2', {'type': 'user', 'uuid': 'a'}, {'type': 'title'})

        self.assertEqual(
            self._read(self.store.merged(SESSION, '3')),
            [{'type': 'user', 'uuid': 'a'}, {'type': 'title'}, {'type': 'title'}],
        )
