"""`CheckoutLock` — one worker at a time in a project's checkout.

There is one directory per project and the agent reads it for the
whole of a run, while `ensure_ready` rewrites it. Two passes on one
project corrupt each other silently, which is the failure this
prevents — and a reply landing during a review is ordinary, not
exotic.
"""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase
from redis.exceptions import RedisError

from services.developer.checkout_lock import CheckoutLock


class CheckoutLockTests(SimpleTestCase):
    def _lock(self, client, project_id='p-1'):
        return CheckoutLock(project_id, client=client)

    def _client(self, taken=True):
        client = mock.Mock()
        client.set.return_value = taken
        return client

    def test_should_key_the_lock_to_the_project(self) -> None:
        """Different projects run in parallel — that is where the
        throughput is."""
        self.assertNotEqual(
            self._lock(self._client(), 'a').key,
            self._lock(self._client(), 'b').key,
        )

    def test_should_take_the_checkout_when_it_is_free(self) -> None:
        client = self._client(taken=True)

        self.assertTrue(self._lock(client).acquire())

        _, kwargs = client.set.call_args
        self.assertTrue(kwargs['nx'])
        self.assertGreater(kwargs['ex'], 0)

    def test_should_stand_down_when_another_worker_has_it(self) -> None:
        self.assertFalse(self._lock(self._client(taken=None)).acquire())

    def test_should_run_unguarded_when_redis_is_unreachable(self) -> None:
        """Refusing every review because the lock store blinked is
        worse than the race it prevents."""
        client = mock.Mock()
        client.set.side_effect = RedisError('no route')

        self.assertTrue(self._lock(client).acquire())

    def test_should_release_only_its_own_lock(self) -> None:
        """A run that overran its TTL no longer owns the key, and
        deleting it would drop the lock a second worker is using."""
        client = self._client()
        lock = self._lock(client)
        lock.acquire()
        client.get.return_value = 'somebody-elses-token'

        lock.release()

        client.delete.assert_not_called()

    def test_should_release_a_lock_it_still_holds(self) -> None:
        client = self._client()
        lock = self._lock(client)
        lock.acquire()
        client.get.return_value = lock._token

        lock.release()

        client.delete.assert_called_once_with(lock.key)

    def test_should_free_the_checkout_when_the_block_ends(self) -> None:
        client = self._client()
        lock = self._lock(client)

        with lock.held() as won:
            self.assertTrue(won)
            client.get.return_value = lock._token

        client.delete.assert_called_once()

    def test_should_free_the_checkout_when_the_block_raises(self) -> None:
        """A run that dies must not leave the project locked until the
        TTL expires."""
        client = self._client()
        lock = self._lock(client)

        with self.assertRaises(RuntimeError):
            with lock.held():
                client.get.return_value = lock._token
                raise RuntimeError('agent died')

        client.delete.assert_called_once()

    def test_should_not_release_a_lock_it_never_won(self) -> None:
        client = self._client(taken=None)

        with self._lock(client).held() as won:
            self.assertFalse(won)

        client.delete.assert_not_called()
