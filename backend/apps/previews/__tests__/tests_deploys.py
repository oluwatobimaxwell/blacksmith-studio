"""Asking for a release, by hand and by a push."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase, override_settings

from apps.github.services.webhook_dispatch import WebhookDispatcher

from apps.previews.enums import PreviewState, ReleaseState, ReleaseTrigger
from apps.previews.models import PreviewEnvironment, PreviewRelease
from apps.previews.services import PreviewDeploys, PreviewUnavailable, SourceCommit
from apps.previews.__tests__._factories import PREVIEW_SETTINGS, PreviewedStarters, seed_starter_project

HEAD = 'apps.previews.services.releases.preview_deploys.PreviewSource.head'


@override_settings(**PREVIEW_SETTINGS)
class RequestTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        patcher = mock.patch(HEAD, return_value=SourceCommit(sha='a' * 40, branch='main', message='Add the booking form\n\nDetails', author='builder'))
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_should_create_the_environment_and_queue_the_head_of_the_default_branch(self) -> None:
        with self.captureOnCommitCallbacks(execute=False):
            release = PreviewDeploys().request(self.project)

        self.assertEqual((release.commit_sha, release.branch, release.state), ('a' * 40, 'main', ReleaseState.QUEUED))
        self.assertEqual(release.environment.state, PreviewState.DEPLOYING)

    def test_should_keep_the_commit_title_and_author(self) -> None:
        with self.captureOnCommitCallbacks(execute=False):
            release = PreviewDeploys().request(self.project)

        self.assertEqual((release.commit_message, release.commit_author), ('Add the booking form', 'builder'))

    def test_should_build_an_earlier_release_again(self) -> None:
        with self.captureOnCommitCallbacks(execute=False):
            first = PreviewDeploys().request(self.project)
            again = PreviewDeploys().redeploy(self.project, str(first.pk))

        self.assertNotEqual(again.pk, first.pk)
        self.assertEqual((again.commit_sha, again.commit_message), (first.commit_sha, first.commit_message))

    def test_should_start_the_release_once_the_transaction_commits(self) -> None:
        with mock.patch('apps.previews.tasks.start_release.delay') as delay:
            with self.captureOnCommitCallbacks(execute=True):
                release = PreviewDeploys().request(self.project)

        delay.assert_called_once_with(str(release.pk))

    def test_should_supersede_a_release_still_waiting(self) -> None:
        with self.captureOnCommitCallbacks(execute=False):
            first = PreviewDeploys().request(self.project)
            PreviewDeploys().request(self.project)

        first.refresh_from_db()
        self.assertEqual(first.state, ReleaseState.SUPERSEDED)

    def test_should_supersede_a_release_stuck_starting(self) -> None:
        with self.captureOnCommitCallbacks(execute=False):
            stuck = PreviewDeploys().request(self.project)
            PreviewRelease.objects.filter(pk=stuck.pk).update(state=ReleaseState.STARTING)
            PreviewDeploys().request(self.project)

        stuck.refresh_from_db()
        self.assertEqual(stuck.state, ReleaseState.SUPERSEDED)

    @mock.patch('apps.previews.services.releases.in_flight_releases.JobLog')
    def test_should_stop_a_release_stuck_starting_so_another_can_be_tried(self, job_log) -> None:
        with self.captureOnCommitCallbacks(execute=False):
            stuck = PreviewDeploys().request(self.project)
        PreviewRelease.objects.filter(pk=stuck.pk).update(state=ReleaseState.STARTING)

        self.assertEqual(PreviewDeploys().stop(self.project), 1)

        stuck.refresh_from_db()
        self.assertEqual((stuck.state, stuck.environment.state), (ReleaseState.FAILED, PreviewState.FAILED))
        job_log.return_value.finish.assert_called_once()

    def test_should_refuse_a_project_that_cannot_have_one(self) -> None:
        project = seed_starter_project(scaffold_state='pending', email='other@example.com')

        with self.assertRaises(PreviewUnavailable):
            PreviewDeploys().request(project)


@override_settings(**PREVIEW_SETTINGS)
class PushTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()

    def push(self, **overrides) -> dict:
        payload = {
            'ref': 'refs/heads/main', 'after': 'b' * 40, 'deleted': False,
            'head_commit': {'message': 'Fix the slot picker\n\nlong body', 'author': {'username': 'pusher'}},
            'repository': {'full_name': 'builder/corner-shop', 'default_branch': 'main'},
        }
        payload.update(overrides)
        return payload

    def test_should_ignore_a_project_with_no_preview_yet(self) -> None:
        with self.captureOnCommitCallbacks(execute=False):
            WebhookDispatcher().handle('push', self.push())

        self.assertFalse(PreviewRelease.objects.exists())

    def test_should_redeploy_a_preview_on_a_push_to_the_default_branch(self) -> None:
        PreviewEnvironment.objects.create(project=self.project, slug='shop', state=PreviewState.LIVE)

        with self.captureOnCommitCallbacks(execute=False):
            WebhookDispatcher().handle('push', self.push())

        release = PreviewRelease.objects.get()
        self.assertEqual((release.commit_sha, release.trigger), ('b' * 40, ReleaseTrigger.PUSH))
        self.assertEqual((release.commit_message, release.commit_author, release.branch), ('Fix the slot picker', 'pusher', 'main'))

    def test_should_redeploy_every_preview_on_the_repository(self) -> None:
        PreviewEnvironment.objects.create(project=self.project, slug='shop', state=PreviewState.LIVE)
        other = seed_starter_project(email='second-workspace@example.com')
        PreviewEnvironment.objects.create(project=other, slug='shop-two', state=PreviewState.LIVE)

        with self.captureOnCommitCallbacks(execute=False):
            WebhookDispatcher().handle('push', self.push(repository={'full_name': 'Builder/Corner-Shop', 'default_branch': 'main'}))

        self.assertEqual(PreviewRelease.objects.count(), 2)

    def test_should_ignore_a_push_to_another_branch(self) -> None:
        PreviewEnvironment.objects.create(project=self.project, slug='shop', state=PreviewState.LIVE)

        with self.captureOnCommitCallbacks(execute=False):
            WebhookDispatcher().handle('push', self.push(ref='refs/heads/feature'))

        self.assertFalse(PreviewRelease.objects.exists())

    def test_should_ignore_a_deleted_branch(self) -> None:
        PreviewEnvironment.objects.create(project=self.project, slug='shop', state=PreviewState.LIVE)

        with self.captureOnCommitCallbacks(execute=False):
            WebhookDispatcher().handle('push', self.push(after='0' * 40, deleted=True))

        self.assertFalse(PreviewRelease.objects.exists())

    def test_should_not_follow_pushes_on_a_preview_that_turned_them_off(self) -> None:
        PreviewEnvironment.objects.create(project=self.project, slug='shop', state=PreviewState.LIVE, auto_deploy=False)

        with self.captureOnCommitCallbacks(execute=False):
            WebhookDispatcher().handle('push', self.push())

        self.assertFalse(PreviewRelease.objects.exists())

    @override_settings(PREVIEW_PUSH_DEPLOYS=False)
    def test_should_not_follow_pushes_when_turned_off(self) -> None:
        PreviewEnvironment.objects.create(project=self.project, slug='shop', state=PreviewState.LIVE)

        with self.captureOnCommitCallbacks(execute=False):
            WebhookDispatcher().handle('push', self.push())

        self.assertFalse(PreviewRelease.objects.exists())
