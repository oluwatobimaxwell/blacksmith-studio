"""A project's tabs hear its preview and its releases change, however they were written, so nothing asks again."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.previews.enums import PreviewState, ReleaseState
from apps.previews.models import PreviewEnvironment, PreviewRelease
from apps.previews.services.releases.in_flight_releases import InFlightReleases
from apps.previews.__tests__._factories import seed_starter_project

BUS = 'apps.previews.services.preview_events.RealtimeBus'


class PreviewEventsTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.environment = PreviewEnvironment.objects.create(project=self.project, slug='shop', state=PreviewState.LIVE)
        patcher = mock.patch(BUS)
        self.bus = patcher.start()
        self.addCleanup(patcher.stop)

    def told(self) -> list[tuple]:
        return [call.args for call in self.bus.preview.publish.call_args_list]

    def test_should_tell_the_project_when_its_preview_or_a_release_is_written(self) -> None:
        self.environment.state = PreviewState.SLEEPING
        self.environment.save(update_fields=['state', 'updated_at'])
        release = PreviewRelease.objects.create(environment=self.environment, commit_sha='a' * 40, trigger='manual')
        release.append_log(['npm install'])
        release.save(update_fields=['build_log', 'updated_at'])

        self.assertEqual(self.told(), [(self.project.pk, 'changed')] * 3)

    def test_should_tell_the_project_when_its_stuck_releases_are_failed_at_once(self) -> None:
        PreviewRelease.objects.create(environment=self.environment, commit_sha='a' * 40, trigger='manual', state=ReleaseState.BUILDING)
        self.bus.reset_mock()

        InFlightReleases.fail(self.environment.releases.all(), 'Stopped.')

        self.assertEqual(self.told(), [(self.project.pk, 'changed')])
