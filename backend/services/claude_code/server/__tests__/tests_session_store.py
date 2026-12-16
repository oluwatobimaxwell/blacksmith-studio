"""The session, read from the bucket and this run's piece written back."""
from __future__ import annotations

import asyncio
import json
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from services.claude_code.server.session_grant import SessionGrant
from services.claude_code.server.session_store import WRITE_EVERY_SECONDS, BucketSessionStore
from services.claude_code.server.signed_object import SignedObject

KEY = {'project_key': 'p', 'session_id': 's'}
SUBAGENT = {**KEY, 'subpath': 'subagents/agent-1'}
GRANT = SessionGrant(id='0b1c2d3e-0000-4000-8000-000000000000', transcript_url='https://read', upload_url='https://write')


class OpenTests(SimpleTestCase):
    """A run carries on its session from the bucket, or starts it under its own id."""

    def setUp(self) -> None:
        self.saved = MagicMock()

    def _open(self, grant=GRANT, **get):
        with patch.object(SignedObject, 'get', **get):
            return BucketSessionStore.open(grant, self.saved)

    def test_should_resume_a_session_the_bucket_holds(self) -> None:
        options = self._open(return_value=b'{"type":"user"}\n').options()

        self.assertEqual(options['resume'], GRANT.id)
        self.assertNotIn('session_id', options)
        self.saved.forget.assert_not_called()

    def test_should_start_a_new_session_under_its_own_id(self) -> None:
        options = self._open(SessionGrant(id=GRANT.id, transcript_url=None, upload_url=GRANT.upload_url)).options()

        self.assertEqual(options['session_id'], GRANT.id)
        self.assertNotIn('resume', options)
        self.saved.forget.assert_called_once_with(GRANT.id)

    def test_should_hand_the_store_every_step_as_it_is_written(self) -> None:
        self.assertEqual(self._open(return_value=b'').options()['session_store_flush'], 'eager')

    def test_should_run_without_the_session_when_it_cannot_be_read(self) -> None:
        self.assertIsNone(self._open(side_effect=OSError('down')))

    def test_should_run_without_a_session_that_is_not_a_transcript(self) -> None:
        """Otherwise every later run of it fails the same way."""
        self.assertIsNone(self._open(return_value=b'{"type":"user"}\n{not json\n'))

    def test_should_open_nothing_for_a_run_without_a_session(self) -> None:
        self.assertIsNone(BucketSessionStore.open(None, self.saved))


class BucketSessionStoreTests(SimpleTestCase):
    def setUp(self) -> None:
        self.bucket = MagicMock()
        self.now = 0.0

    def _store(self, *, started: bool = True) -> BucketSessionStore:
        grant = SessionGrant(id='s', transcript_url='https://read' if started else None, upload_url='https://write')
        return BucketSessionStore(grant, bucket=self.bucket, clock=lambda: self.now)

    def _written(self, call: int = -1) -> list[dict]:
        body = self.bucket.put.call_args_list[call].args[1]
        return [json.loads(line) for line in body.splitlines()]

    def test_should_load_the_session_it_read(self) -> None:
        self.bucket.get.return_value = b'{"type":"user","uuid":"a"}\n'
        store = self._store()

        self.assertTrue(store.fetch())
        self.assertEqual(asyncio.run(store.load(KEY)), [{'type': 'user', 'uuid': 'a'}])

    def test_should_have_nothing_to_load_for_a_session_not_yet_started(self) -> None:
        store = self._store(started=False)

        self.assertFalse(store.fetch())
        self.assertIsNone(asyncio.run(store.load(KEY)))
        self.bucket.get.assert_not_called()

    def test_should_write_the_whole_run_so_far_once_it_is_due(self) -> None:
        store = self._store()

        async def run() -> None:
            await store.append(KEY, [{'uuid': 'a'}])
            self.bucket.put.assert_not_called()
            self.now = WRITE_EVERY_SECONDS
            await store.append(KEY, [{'uuid': 'b'}])
            await store._writing

        asyncio.run(run())

        self.assertEqual(self.bucket.put.call_args.args[0], 'https://write')
        self.assertEqual(self._written(), [{'uuid': 'a'}, {'uuid': 'b'}])

    def test_should_write_what_is_left_when_the_run_ends(self) -> None:
        store = self._store()

        async def run() -> None:
            self.now = WRITE_EVERY_SECONDS
            await store.append(KEY, [{'uuid': 'a'}])
            await store.append(KEY, [{'uuid': 'b'}])
            await store.close()

        asyncio.run(run())

        self.assertEqual(self._written(), [{'uuid': 'a'}, {'uuid': 'b'}])

    def test_should_not_send_the_same_piece_again_when_the_run_ends(self) -> None:
        store = self._store()

        async def run() -> None:
            self.now = WRITE_EVERY_SECONDS
            await store.append(KEY, [{'uuid': 'a'}])
            await store.close()

        asyncio.run(run())

        self.bucket.put.assert_called_once()

    def test_should_still_write_the_end_after_a_write_that_failed(self) -> None:
        self.bucket.put.side_effect = [OSError('down'), None]
        store = self._store()

        async def run() -> None:
            self.now = WRITE_EVERY_SECONDS
            await store.append(KEY, [{'uuid': 'a'}])
            await store.close()

        asyncio.run(run())

        self.assertEqual(self.bucket.put.call_count, 2)
        self.assertEqual(self._written(), [{'uuid': 'a'}])

    def test_should_keep_only_the_main_transcript(self) -> None:
        store = self._store()

        async def run() -> None:
            await store.append(SUBAGENT, [{'uuid': 'a'}])
            await store.close()

        asyncio.run(run())

        self.bucket.put.assert_not_called()
        self.assertIsNone(asyncio.run(store.load(SUBAGENT)))
