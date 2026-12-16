"""Following an environment: its services' lines and its containers' changes, streamed."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from services.preview_host.server.environments import EnvironmentFollow
from services.preview_host.server.naming import Labels


class Stream(list):
    """A daemon stream: iterable, and closed when the follow ends."""

    closed = False

    def close(self) -> None:
        self.closed = True


def follow(events: list, logs: dict[str, list]) -> tuple[EnvironmentFollow, list[Stream]]:
    streams = [Stream(events)]
    containers = {}
    for service, chunks in logs.items():
        stream = Stream(chunks)
        streams.append(stream)
        containers[service] = mock.Mock(**{'logs.return_value': stream})
    client = mock.Mock(**{'events.return_value': streams[0]})
    environments = mock.Mock(**{'newest.return_value': containers})
    return EnvironmentFollow(client, environments), streams


def collected(follower: EnvironmentFollow, seconds: float = 0.3) -> list[dict]:
    return [item for item in follower.stream('r', seconds) if not item.get('alive')]


class FollowTests(SimpleTestCase):
    def test_should_stream_each_line_its_app_services_print(self) -> None:
        follower, _ = follow([], {'api': [b'2026-11-22T10:00:00Z GET /\n2026-11-22T10:00:01Z GET /health\n'], 'web': [b'ready\n']})

        found = collected(follower)

        printed = {}
        for item in found:
            printed.setdefault(item['service'], []).extend(item['lines'])
        self.assertEqual(printed, {'api': ['2026-11-22T10:00:00Z GET /', '2026-11-22T10:00:01Z GET /health'], 'web': ['ready']})

    def test_should_follow_only_the_app_containers(self) -> None:
        follower, _ = follow([], {})

        collected(follower, 0.05)

        follower._environments.newest.assert_called_once_with('r', role=Labels.APP)

    def test_should_say_when_a_container_changes(self) -> None:
        follower, _ = follow([{'status': 'die'}, {'Action': 'health_status: unhealthy'}], {})

        found = collected(follower)

        self.assertTrue(found)
        self.assertTrue(all(item == {'changed': True} for item in found))

    def test_should_say_nothing_for_an_event_that_changes_nothing(self) -> None:
        follower, _ = follow([{'status': 'exec_start: sh'}], {})

        self.assertEqual(collected(follower), [])

    def test_should_close_every_stream_once_it_ends(self) -> None:
        follower, streams = follow([], {'api': []})

        collected(follower, 0.05)

        self.assertTrue(all(stream.closed for stream in streams))

    def test_should_say_it_is_alive_when_quiet(self) -> None:
        follower, _ = follow([], {})

        with mock.patch.object(EnvironmentFollow, 'ALIVE_SECONDS', 0.05):
            found = list(follower.stream('r', 0.2))

        self.assertIn({'alive': True}, found)
