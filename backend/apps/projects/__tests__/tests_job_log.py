"""A long job's console.

Redis rather than a table, because these lines matter while they
scroll and are noise an hour later — what happened and why is on
`Build`, permanently. So what is worth holding is that the buffer
stays capped, that a reader arriving mid-run gets what has been
printed so far, and that Redis being down never stops the job.
"""

from __future__ import annotations

from unittest import mock

from django.test import TestCase
from redis.exceptions import RedisError

from apps.projects.services import JobLog, JobState
from apps.projects.services.job_log import MAX_LINES


class FakeRedis:
    """Enough of a Redis to hold a list and a hash."""

    def __init__(self) -> None:
        self.lists: dict[str, list[str]] = {}
        self.hashes: dict[str, dict[str, str]] = {}
        self.expiries: dict[str, int] = {}

    def pipeline(self):
        return _Pipeline(self)

    def delete(self, *keys) -> None:
        for key in keys:
            self.lists.pop(key, None)
            self.hashes.pop(key, None)


class _Pipeline:
    def __init__(self, store: FakeRedis) -> None:
        self._store = store
        self._results: list = []

    def rpush(self, key, value):
        self._store.lists.setdefault(key, []).append(value)
        self._results.append(None)

    def ltrim(self, key, start, end):
        rows = self._store.lists.get(key, [])
        self._store.lists[key] = rows[start:] if end == -1 else rows
        self._results.append(None)

    def expire(self, key, ttl):
        self._store.expiries[key] = ttl
        self._results.append(None)

    def hset(self, key, mapping=None, **_):
        self._store.hashes.setdefault(key, {}).update(mapping or {})
        self._results.append(None)

    def lrange(self, key, start, end):
        self._results.append(list(self._store.lists.get(key, [])))

    def hgetall(self, key):
        self._results.append(dict(self._store.hashes.get(key, {})))

    def execute(self):
        return self._results


class JobLogTestCase(TestCase):
    def setUp(self) -> None:
        self.store = FakeRedis()
        self.publisher = mock.Mock()

    def log(self) -> JobLog:
        return JobLog(
            project_id='p1',
            kind='scaffold',
            client=self.store,
            publisher=self.publisher,
        )


class ConsoleTests(JobLogTestCase):
    def test_should_hand_back_what_has_been_printed_so_far(self) -> None:
        # The realtime layer has no replay, so a tab opening mid-run
        # reads the buffer or it sees an empty box.
        console = self.log()
        console.write('npm install')
        console.write('added 412 packages')

        self.assertEqual(
            self.log().snapshot().lines,
            ['npm install', 'added 412 packages'],
        )

    def test_should_keep_a_screenful_and_drop_the_rest(self) -> None:
        # A console, not an archive: nobody scrolls back through an
        # npm install, and an unbounded list in Redis is a leak.
        console = self.log()
        for index in range(MAX_LINES + 50):
            console.write(f'line {index}')

        self.assertEqual(len(self.log().snapshot().lines), MAX_LINES)

    def test_should_expire_on_its_own(self) -> None:
        # Nothing sweeps this up, so it has to sweep itself.
        self.log().write('anything')

        self.assertTrue(self.store.expiries)

    def test_should_ignore_a_blank_line(self) -> None:
        self.log().write('   ')

        self.assertEqual(self.log().snapshot().lines, [])

    def test_should_start_a_retry_from_empty(self) -> None:
        # A second attempt is a new run, and reading the failed one's
        # output above it would be a lie about what is happening.
        console = self.log()
        console.write('the first attempt')

        console.open()

        self.assertEqual(console.snapshot().lines, [])


class AnnouncingTests(JobLogTestCase):
    """The console is useless if the line only reaches Redis."""

    def test_should_send_every_line_on(self) -> None:
        self.log().write('added 412 packages')

        self.publisher.announce.assert_called_once_with(
            project_id='p1', kind='scaffold', line='added 412 packages',
        )

    def test_should_send_the_ending_on(self) -> None:
        self.log().finish(ok=False, reason='GitHub said no.')

        self.publisher.announce.assert_called_once_with(
            project_id='p1', kind='scaffold', state='failed',
            reason='GitHub said no.',
        )

    def test_should_still_keep_a_line_it_could_not_send(self) -> None:
        # A broken channel layer must not cost the reader the buffer
        # their next refresh reads.
        self.publisher.announce.side_effect = RuntimeError('no channel')

        try:
            self.log().write('a line')
        except RuntimeError:
            self.fail('a broken bus must not break the job')

        self.assertEqual(self.log().snapshot().lines, ['a line'])


class EndingTests(JobLogTestCase):
    def test_should_say_it_finished(self) -> None:
        console = self.log()
        console.finish(ok=True)

        self.assertEqual(self.log().snapshot().state, JobState.DONE)

    def test_should_carry_why_it_failed(self) -> None:
        console = self.log()
        console.finish(ok=False, reason='GitHub would not take the commit.')

        snapshot = self.log().snapshot()
        self.assertEqual(snapshot.state, JobState.FAILED)
        self.assertEqual(snapshot.reason, 'GitHub would not take the commit.')

    def test_should_read_as_running_before_anything_ends(self) -> None:
        self.assertEqual(self.log().snapshot().state, JobState.RUNNING)


class RedisDownTests(JobLogTestCase):
    """Showing nothing is the right failure. It must never be what
    stops a build."""

    def test_should_swallow_a_write_that_cannot_be_kept(self) -> None:
        self.store.pipeline = mock.Mock(side_effect=RedisError('down'))

        self.log().write('a line')  # must not raise

    def test_should_answer_empty_when_it_cannot_read(self) -> None:
        self.store.pipeline = mock.Mock(side_effect=RedisError('down'))

        snapshot = self.log().snapshot()

        self.assertEqual(snapshot.lines, [])
        self.assertEqual(snapshot.state, JobState.RUNNING)
