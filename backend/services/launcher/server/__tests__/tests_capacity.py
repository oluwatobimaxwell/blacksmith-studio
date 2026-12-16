"""Whether the node can take another sandbox.

Docker answers this question badly: `mem_limit` is a ceiling, not a
reservation, so a hundred containers capped at 4GB all start on a 16GB
machine and are then killed one by one. Nothing refuses at the door,
so the door is ours.
"""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase


def _capacity(mem_gb: float = 16, **env):
    from services.launcher.server.capacity import Capacity

    client = mock.Mock()
    client.info.return_value = {'MemTotal': int(mem_gb * 1024 ** 3)}
    with mock.patch.dict('os.environ', env, clear=False):
        made = Capacity(client=client)
        made.limit()
    return made


class DerivedLimitTests(SimpleTestCase):
    def test_should_leave_the_rest_of_the_stack_room(self) -> None:
        """The node is also running the thing that asked, a database
        and a queue. A full node and a broken one are different."""
        # 16GB * 0.6 = 9.6GB, at 4GB each.
        self.assertEqual(_capacity(mem_gb=16).limit(), 2)

    def test_should_scale_with_the_node(self) -> None:
        self.assertEqual(_capacity(mem_gb=64).limit(), 9)

    def test_should_allow_one_on_a_small_node(self) -> None:
        """One at a time is slow. Zero is a feature that silently
        never runs, which is much harder to notice."""
        self.assertEqual(_capacity(mem_gb=2).limit(), 1)

    def test_should_allow_one_when_the_daemon_will_not_say(self) -> None:
        from services.launcher.server.capacity import Capacity

        client = mock.Mock()
        client.info.side_effect = OSError('no daemon')

        self.assertEqual(Capacity(client=client).limit(), 1)


class OverrideTests(SimpleTestCase):
    def test_should_prefer_a_number_somebody_set(self) -> None:
        """A derivation cannot know what else is planned for the
        node."""
        self.assertEqual(
            _capacity(mem_gb=64, MAX_SANDBOXES='3').limit(), 3,
        )

    def test_should_ignore_a_setting_that_is_not_a_number(self) -> None:
        self.assertEqual(
            _capacity(mem_gb=16, MAX_SANDBOXES='lots').limit(), 2,
        )

    def test_should_take_a_headroom_fraction(self) -> None:
        self.assertEqual(
            _capacity(mem_gb=16, SANDBOX_HEADROOM='1').limit(), 4,
        )

    def test_should_ignore_a_nonsense_headroom(self) -> None:
        """A fraction above one would promise memory the node does not
        have."""
        self.assertEqual(
            _capacity(mem_gb=16, SANDBOX_HEADROOM='5').limit(), 2,
        )


class RoomTests(SimpleTestCase):
    def test_should_refuse_once_full(self) -> None:
        capacity = _capacity(mem_gb=16)

        self.assertTrue(capacity.has_room(1))
        self.assertFalse(capacity.has_room(2))

    def test_should_ask_the_daemon_once(self) -> None:
        """The node's memory does not change while the process is up,
        and a round trip in front of every run is a round trip in
        front of every run."""
        from services.launcher.server.capacity import Capacity

        client = mock.Mock()
        client.info.return_value = {'MemTotal': 16 * 1024 ** 3}
        capacity = Capacity(client=client)

        capacity.limit()
        capacity.limit()

        client.info.assert_called_once()


class _SlowContainers:
    """Counts what it started, and takes its time starting it."""

    def __init__(self) -> None:
        self.made: list[str] = []

    def find(self, label: str, value: str) -> list[dict]:
        return [{'id': ref} for ref in self.made]

    def create(self, *, ref: str, role: str, token: str) -> dict:
        import time

        time.sleep(0.05)
        self.made.append(ref)
        return {'id': ref, 'name': ref, 'endpoint': ''}


class ConcurrentCreateTests(SimpleTestCase):
    def test_should_not_let_two_creates_take_the_last_slot(self) -> None:
        """Each request has a thread of its own, so both would count one
        free slot before either had started anything."""
        import threading

        from services.launcher.server.handler import LauncherHandler

        containers = _SlowContainers()
        statuses: list[int] = []

        def create(ref: str) -> None:
            handler = LauncherHandler.__new__(LauncherHandler)
            handler._send = lambda status, body: statuses.append(status)
            handler._create({'ref': ref, 'role': 'agent', 'token': 't' * 64})

        with mock.patch.object(LauncherHandler, '_containers', containers), \
                mock.patch.object(LauncherHandler, '_capacity', _capacity(mem_gb=16, MAX_SANDBOXES='1')):
            threads = [threading.Thread(target=create, args=(f'run-{n}',)) for n in range(2)]
            for thread in threads:
                thread.start()
            for thread in threads:
                thread.join(5)

        self.assertEqual(len(containers.made), 1)
        self.assertEqual(sorted(statuses), [200, 503])
