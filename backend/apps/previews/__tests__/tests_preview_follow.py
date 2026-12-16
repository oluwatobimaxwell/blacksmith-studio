"""A running preview followed on its host while somebody watches: what it prints and each change, pushed to its channel."""

from __future__ import annotations

import threading
from unittest import mock

from django.core.cache import cache
from django.test import TestCase

from apps.previews.enums import PreviewState
from apps.previews.models import PreviewEnvironment, PreviewRelease
from apps.previews.services import PreviewFollow, PreviewHostError
from apps.previews.__tests__._factories import seed_starter_project
from apps.previews.__tests__._fake_host import FakeHost

BUS = 'apps.previews.services.environments.preview_follow.RealtimeBus'


class StopAfter(FakeHost):
    """Stops the follow once the host has said everything, as a watcher leaving would."""

    def __init__(self, stop: threading.Event) -> None:
        super().__init__()
        self.stop = stop

    def follow(self, ref, *, seconds):
        yield from super().follow(ref, seconds=seconds)
        self.stop.set()


class PreviewFollowTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.environment = PreviewEnvironment.objects.create(project=self.project, slug='shop', state=PreviewState.LIVE)
        release = PreviewRelease.objects.create(environment=self.environment, commit_sha='a' * 40, trigger='manual')
        PreviewEnvironment.objects.filter(pk=self.environment.pk).update(live_release=release)
        cache.delete(f'previews:follow:{self.project.pk}')
        self.stop = threading.Event()
        self.host = StopAfter(self.stop)
        patcher = mock.patch(BUS)
        self.bus = patcher.start()
        self.addCleanup(patcher.stop)

    def test_should_push_what_each_service_printed(self) -> None:
        self.host.followed = [{'service': 'api', 'lines': ['2026-11-22T10:00:00Z GET /', 'plain']}, {'alive': True}]

        PreviewFollow(self.host).run(self.project.pk, self.stop)

        self.bus.preview_log.publish.assert_called_once_with(self.project.pk, 'appended', service='api', lines=[
            {'at': '2026-11-22T10:00:00Z', 'text': 'GET /'}, {'at': '', 'text': 'plain'},
        ])
        self.bus.preview_services.publish.assert_not_called()

    def test_should_tell_the_services_when_a_container_changed(self) -> None:
        self.host.followed = [{'changed': True}]

        PreviewFollow(self.host).run(self.project.pk, self.stop)

        self.bus.preview_services.publish.assert_called_once_with(self.project.pk, 'changed')

    def test_should_leave_the_follow_to_whoever_already_has_it(self) -> None:
        cache.add(f'previews:follow:{self.project.pk}', True, 30)

        PreviewFollow(self.host).run(self.project.pk, self.stop)

        self.assertEqual(self.host.named('follow'), [])

    def test_should_give_the_follow_up_once_done(self) -> None:
        PreviewFollow(self.host).run(self.project.pk, self.stop)

        self.assertTrue(cache.add(f'previews:follow:{self.project.pk}', True, 30))

    def test_should_not_follow_a_preview_asleep(self) -> None:
        PreviewEnvironment.objects.filter(pk=self.environment.pk).update(state=PreviewState.SLEEPING)

        PreviewFollow(self.host).run(self.project.pk, self.stop)

        self.assertEqual(self.host.named('follow'), [])

    def test_should_wait_quietly_when_the_host_fails(self) -> None:
        self.host.follow_error = PreviewHostError('unreachable')

        with mock.patch.object(self.stop, 'wait', side_effect=lambda _: self.stop.set()) as waited:
            PreviewFollow(self.host).run(self.project.pk, self.stop)

        waited.assert_called_once_with(PreviewFollow.RETRY_SECONDS)
        self.bus.preview_log.publish.assert_not_called()
