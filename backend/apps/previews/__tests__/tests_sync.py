"""The rows and the preview node, brought into line."""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.projects.models import ProjectStatus

from apps.previews.enums import PreviewState, ReleaseState
from apps.previews.models import PreviewEnvironment, PreviewRelease
from apps.previews.services import PreviewSync
from apps.previews.__tests__._factories import PREVIEW_SETTINGS, PreviewedStarters, config, seed_starter_project
from apps.previews.__tests__._fake_host import FakeHost


@override_settings(**PREVIEW_SETTINGS)
class SyncTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.environment = PreviewEnvironment.objects.create(
            project=self.project, slug='shop', state=PreviewState.LIVE,
            last_deployed_at=timezone.now(),
        )
        self.host = FakeHost()

    def hosted(self, **fields) -> None:
        self.host.hosted = [{'ref': self.environment.ref, 'running': True, 'received_bytes': 0, **fields}]

    def sync(self):
        report = PreviewSync(host=self.host, config=config()).run()
        self.environment.refresh_from_db()
        return report

    def test_should_sleep_a_preview_nobody_deployed_or_visited_for_its_idle_minutes(self) -> None:
        PreviewEnvironment.objects.filter(pk=self.environment.pk).update(
            last_deployed_at=timezone.now() - timedelta(minutes=31),
        )
        self.hosted()

        self.assertEqual(self.sync().slept, 1)
        self.assertEqual(self.environment.state, PreviewState.SLEEPING)
        self.assertEqual(self.host.named('sleep'), [('sleep', self.environment.ref)])

    def test_should_keep_a_bigger_size_awake_for_longer(self) -> None:
        from apps.billing.models import Plan, PreviewSize, Subscription

        plan = Subscription.objects.get(organization=self.project.organization).plan_slug
        Plan.objects.filter(slug=plan).update(preview_size=PreviewSize.objects.get(slug='medium'))
        PreviewEnvironment.objects.filter(pk=self.environment.pk).update(
            last_deployed_at=timezone.now() - timedelta(minutes=31),
        )
        self.hosted()

        self.assertEqual(self.sync().slept, 0)

    def test_should_count_traffic_as_a_visit(self) -> None:
        PreviewEnvironment.objects.filter(pk=self.environment.pk).update(
            last_deployed_at=timezone.now() - timedelta(minutes=31),
        )
        self.hosted(received_bytes=1200)

        report = self.sync()

        self.assertEqual((report.visited, report.slept), (1, 0))
        self.assertEqual(self.environment.received_bytes, 1200)
        self.assertEqual(self.environment.state, PreviewState.LIVE)

    def test_should_sleep_the_preview_of_an_archived_project(self) -> None:
        self.project.status = ProjectStatus.ARCHIVED
        self.project.save()
        self.hosted()

        self.assertEqual(self.sync().slept, 1)

    def test_should_notice_a_preview_a_visitor_woke(self) -> None:
        PreviewEnvironment.objects.filter(pk=self.environment.pk).update(state=PreviewState.SLEEPING)
        self.hosted()

        self.assertEqual(self.sync().woken, 1)
        self.assertEqual(self.environment.state, PreviewState.LIVE)

    def test_should_mark_a_preview_the_host_lost(self) -> None:
        self.assertEqual(self.sync().lost, 1)
        self.assertEqual(self.environment.state, PreviewState.FAILED)

    def test_should_leave_a_preview_mid_release_alone(self) -> None:
        PreviewRelease.objects.create(
            environment=self.environment, commit_sha='c' * 40, trigger='manual', state=ReleaseState.BUILDING,
        )

        self.assertEqual(self.sync().lost, 0)
        self.assertEqual(self.environment.state, PreviewState.LIVE)

    def test_should_remove_what_the_host_runs_for_no_row(self) -> None:
        self.hosted()
        self.host.hosted.append({'ref': 'orphan', 'running': True})

        self.assertEqual(self.sync().removed, 1)
        self.assertEqual(self.host.named('remove'), [('remove', 'orphan')])

    def test_should_fail_a_release_whose_next_step_never_ran(self) -> None:
        stuck = PreviewRelease.objects.create(
            environment=self.environment, commit_sha='c' * 40, trigger='manual', state=ReleaseState.BUILDING,
        )
        PreviewRelease.objects.filter(pk=stuck.pk).update(created_at=timezone.now() - timedelta(hours=2))
        self.hosted()

        report = self.sync()

        stuck.refresh_from_db()
        self.assertEqual(report.abandoned, 1)
        self.assertEqual(stuck.state, ReleaseState.FAILED)
        self.assertEqual(stuck.error, 'The deploy stopped before it finished. Deploy again.')
