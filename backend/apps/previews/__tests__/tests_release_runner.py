"""One release, from a commit to traffic."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase, override_settings

from apps.billing.models import Plan, PreviewSize, Subscription

from apps.previews.enums import PreviewState, ReleaseState
from apps.previews.models import PreviewEnvironment, PreviewRelease
from apps.previews.release_signals import preview_went_live
from apps.previews.services import PreviewHostBusy, PreviewHostError, PreviewMessages, ReleaseRunner, StepResult
from apps.previews.__tests__._factories import PREVIEW_SETTINGS, PreviewedStarters, seed_starter_project
from apps.previews.__tests__._fake_host import FakeHost

LINK = 'apps.previews.services.releases.release_runner.PreviewSource.link'


@override_settings(**PREVIEW_SETTINGS)
class _Runner(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.environment = PreviewEnvironment.objects.create(
            project=self.project, slug='shop', state=PreviewState.DEPLOYING,
        )
        self.release = self.make_release()
        self.host = FakeHost()
        self.log = mock.Mock()
        for target, value in (
            (LINK, mock.Mock(return_value='https://codeload.github.com/x')),
            ('apps.previews.services.releases.release_runner.JobLog', mock.Mock(return_value=self.log)),
        ):
            patcher = mock.patch(target, value)
            patcher.start()
            self.addCleanup(patcher.stop)

    def make_release(self, **fields) -> PreviewRelease:
        return PreviewRelease.objects.create(
            environment=self.environment, commit_sha='c' * 40, branch='main', trigger='manual', **fields,
        )

    def plan_slug(self) -> str:
        return Subscription.objects.get(organization=self.project.organization).plan_slug

    def runner(self, release: PreviewRelease | None = None) -> ReleaseRunner:
        release = release or self.release
        release.refresh_from_db()
        return ReleaseRunner(release, host=self.host)

    def state(self, release: PreviewRelease | None = None) -> str:
        release = release or self.release
        release.refresh_from_db()
        return release.state


class StartTests(_Runner):
    def test_should_ask_for_the_environment_then_the_build(self) -> None:
        self.assertEqual(self.runner().start(), StepResult.NEXT)

        self.release.refresh_from_db()
        self.assertEqual([service['label'] for service in self.release.services], ['Backend', 'Frontend'])

        ensure = self.host.named('ensure')[0]
        self.assertEqual(ensure[2], 'shop.preview.test')
        # The workspace's plan gives Small previews, which have no Redis.
        self.assertEqual(set(ensure[3]), {'postgres'})
        self.assertEqual(self.host.named('build')[0][3], 'https://codeload.github.com/x')
        self.assertEqual(self.state(), ReleaseState.BUILDING)

    def test_should_size_redis_from_the_plan(self) -> None:
        Plan.objects.filter(slug=self.plan_slug()).update(preview_size=PreviewSize.objects.get(slug='medium'))

        self.runner().start()

        self.assertEqual(self.host.named('ensure')[0][3]['redis'], {'memory_mb': 64})

    def test_should_wait_when_every_builder_is_busy(self) -> None:
        self.host.build = mock.Mock(side_effect=PreviewHostBusy('at_capacity'))

        self.assertEqual(self.runner().start(), StepResult.AGAIN)
        self.assertEqual(self.state(), ReleaseState.QUEUED)

    def test_should_wait_for_a_free_slot_when_the_server_is_full(self) -> None:
        self.host.build = mock.Mock(side_effect=PreviewHostBusy('no_room'))

        self.assertEqual(self.runner().start(), StepResult.AGAIN)
        self.release.refresh_from_db()
        self.assertEqual(self.release.state, ReleaseState.QUEUED)
        self.assertIn(PreviewMessages.WAITING_FOR_ROOM, self.release.build_log)

    def test_should_fail_in_words_when_the_host_is_down(self) -> None:
        self.host.ensure = mock.Mock(side_effect=PreviewHostError('connection refused'))

        self.runner().start()

        self.release.refresh_from_db()
        self.assertEqual(self.release.state, ReleaseState.FAILED)
        self.assertEqual(self.release.error, PreviewMessages.HOST_DOWN)
        self.environment.refresh_from_db()
        self.assertEqual(self.environment.state, PreviewState.FAILED)

    def test_should_stop_a_release_a_newer_one_replaced(self) -> None:
        self.make_release()

        self.assertEqual(self.runner().start(), StepResult.DONE)
        self.assertEqual(self.state(), ReleaseState.SUPERSEDED)
        self.assertFalse(self.host.named('build'))


class PollTests(_Runner):
    def setUp(self) -> None:
        super().setUp()
        PreviewRelease.objects.filter(pk=self.release.pk).update(state=ReleaseState.BUILDING)

    def test_should_copy_new_lines_to_the_console_and_remember_where_it_got_to(self) -> None:
        self.host.build_answer = {'state': 'running', 'lines': ['Step 1/9', 'Step 2/9'], 'cursor': 2}

        self.assertEqual(self.runner().poll(), StepResult.AGAIN)

        self.log.write.assert_has_calls([mock.call('Step 1/9'), mock.call('Step 2/9')])
        self.release.refresh_from_db()
        self.assertEqual(self.release.log_cursor, 2)

    def test_should_keep_what_the_build_printed_on_the_release(self) -> None:
        self.host.build_answer = {'state': 'running', 'lines': ['Step 1/9', 'Step 2/9'], 'cursor': 2}

        self.runner().poll()

        self.release.refresh_from_db()
        self.assertEqual(self.release.build_log, 'Step 1/9\nStep 2/9\n')

    def test_should_move_on_when_the_build_is_done(self) -> None:
        self.host.build_answer = {'state': 'done', 'lines': [], 'cursor': 9}

        self.assertEqual(self.runner().poll(), StepResult.NEXT)
        self.assertEqual(self.state(), ReleaseState.STARTING)

    def test_should_fail_when_the_build_fails(self) -> None:
        self.host.build_answer = {'state': 'failed', 'lines': ['npm ERR!'], 'cursor': 1, 'error': 'exit 1'}

        self.runner().poll()

        self.release.refresh_from_db()
        self.assertEqual(self.release.error, PreviewMessages.BUILD_FAILED)


class RollTests(_Runner):
    def setUp(self) -> None:
        super().setUp()
        PreviewRelease.objects.filter(pk=self.release.pk).update(
            state=ReleaseState.STARTING, services=[{'name': 'api'}, {'name': 'web'}],
        )

    def test_should_put_the_release_live_and_retire_the_last_one(self) -> None:
        old = self.make_release(state=ReleaseState.LIVE)
        PreviewRelease.objects.filter(pk=old.pk).update(created_at=self.release.created_at.replace(year=2020))
        self.environment.live_release = old
        self.environment.save()

        self.assertEqual(self.runner().roll(), StepResult.DONE)

        self.environment.refresh_from_db()
        self.assertEqual(self.environment.live_release_id, self.release.pk)
        self.assertEqual(self.environment.state, PreviewState.LIVE)
        self.assertEqual(self.state(old), ReleaseState.RETIRED)
        services = self.host.named('release')[0][4]
        self.assertEqual([service['name'] for service in services], ['api', 'web'])
        self.assertEqual(self.host.named('release')[0][5], {'cpus': 0.5, 'memory_mb': 512})

    def test_should_tell_the_product_a_preview_went_live(self) -> None:
        heard = mock.Mock()
        preview_went_live.connect(heard)
        self.addCleanup(preview_went_live.disconnect, heard)

        self.runner().roll()

        self.assertEqual(heard.call_args.kwargs['environment'], self.environment)

    def test_should_keep_the_old_release_serving_when_the_new_one_does_not_start(self) -> None:
        old = self.make_release(state=ReleaseState.LIVE)
        PreviewRelease.objects.filter(pk=old.pk).update(created_at=self.release.created_at.replace(year=2020))
        self.environment.live_release = old
        self.environment.state = PreviewState.LIVE
        self.environment.save()
        self.host.release_error = PreviewHostError('not ready', status=502, logs='Traceback: ImportError')

        self.runner().roll()

        self.release.refresh_from_db()
        self.assertEqual(self.release.error, PreviewMessages.START_FAILED)
        self.environment.refresh_from_db()
        self.assertEqual((self.environment.state, self.environment.live_release_id), (PreviewState.LIVE, old.pk))
        self.log.write.assert_any_call('Traceback: ImportError')
