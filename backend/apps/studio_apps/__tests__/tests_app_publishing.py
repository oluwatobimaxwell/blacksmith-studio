"""Publishing an app built in Studio: its latest save built in a build box with the version asked, installed through
the upload's checks as the admin who pressed Publish, the save kept as the version's source."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.utils import timezone

from apps.organizations.__tests__.factories import make_manager, make_user
from apps.organizations.enums import ManagerRole
from apps.studio_apps.__tests__._app_upload_test_case import AppUploadTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.__tests__._fake_build_box import FakeBuildBox
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import App, AppInstallation, AppPublish, AppPublishState, AppSource
from apps.studio_apps.publishing import AppPublishing
from apps.studio_apps.sources import AppSourceHistory
from apps.uploads.enums import UploadPurpose
from apps.uploads.services.upload_grants import UploadGrants


class AppPublishingTests(AppUploadTestCase):
    def setUp(self) -> None:
        super().setUp()
        self._publish(bundle_zip(manifest()))
        self.app = AppInstallation.objects.select_related('app').get(app__key='acme.roadmap').app
        self.project = self._project()
        for where in (
            'apps.studio_apps.sources.app_source_history.Bucket',
            'apps.studio_apps.sources.app_source_files.Bucket',
            'apps.uploads.services.upload_grants.Bucket',
        ):
            patcher = patch(where, return_value=self.bucket)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.url = f'/api/organizations/{self.workspace.pk}/apps/builds/{self.app.pk}/publish/'

    def _save(self, version: str) -> AppSource:
        data = bundle_zip(manifest(version=version))
        granted = UploadGrants(bucket=self.bucket).grant(
            user=self.admin,
            purpose=UploadPurpose.APP_SOURCE,
            owner_id=str(self.app.pk),
            name='source.zip',
            content_type='application/zip',
            size=len(data),
        )
        self.bucket.arrive(granted.upload.key, size=len(data), content_type='application/zip')
        self.bucket.bodies[granted.upload.key] = data
        return AppSourceHistory(bucket=self.bucket).save(
            user=self.admin, app=self.app, upload_id=str(granted.upload.pk)
        )

    def _run(self, version: str, **box) -> AppPublish:
        return self._build(AppPublishing().start(user=self.admin, app=self.app, version=version), **box)

    def _build(self, publish: AppPublish, **box) -> AppPublish:
        with patch('apps.studio_apps.publishing.app_publishing.AppBuildBox', FakeBuildBox(self.bucket, **box)):
            AppPublishing().run(publish)
        publish.refresh_from_db()
        return publish

    def test_should_suggest_the_patch_after_the_published_version_or_a_newer_saved_one(self) -> None:
        self._save('1.0.0')
        self.assertEqual(self.client.get(self.url).data['suggested'], '1.0.1')

        self._save('1.2.0')
        plan = self.client.get(self.url).data

        self.assertEqual((plan['saved'], plan['published'], plan['suggested']), ('1.2.0', '1.0.0', '1.2.0'))
        self.assertTrue(plan['can_publish'])
        self.assertIsNone(plan['latest'])

    def test_should_publish_the_save_as_a_new_version_kept_with_the_save_it_was_built_from(self) -> None:
        self._save('1.0.0')

        with self.captureOnCommitCallbacks():
            publish = self._run('1.0.1')

        installation = AppInstallation.objects.get(app=self.app)
        newest = AppSourceHistory.latest(self.app)
        self.assertEqual(publish.state, AppPublishState.PUBLISHED)
        self.assertEqual(installation.version.version, '1.0.1')
        self.assertEqual(installation.version.source, newest)
        self.assertEqual(newest.commit, 'c0ffee')
        self.assertEqual(self.client.get(self.url).data['saved'], '1.0.1')

    def test_should_refuse_a_version_not_newer_than_the_published_one(self) -> None:
        self._save('1.0.0')

        response = self.client.post(self.url, {'version': '1.0.0'}, format='json')

        self.assertEqual(response.status_code, 400)
        self.assertIn('not newer than 1.0.0', response.data['detail'])
        self.assertFalse(AppPublish.objects.exists())

    def test_should_refuse_with_nothing_saved_or_while_one_is_building(self) -> None:
        with self.assertRaisesMessage(AppRefused, 'Nothing of this app is saved yet'):
            AppPublishing().start(user=self.admin, app=self.app, version='1.0.1')
        self._save('1.0.0')

        with patch('apps.studio_apps.tasks.publish_app.delay') as queued, self.captureOnCommitCallbacks(execute=True):
            response = self.client.post(self.url, {'version': '1.0.1'}, format='json')
        again = self.client.post(self.url, {'version': '1.0.2'}, format='json')

        self.assertEqual(response.status_code, 202, response.content)
        queued.assert_called_once_with(publish_id=response.data['id'])
        self.assertEqual(again.status_code, 400)
        self.assertIn('being published already', again.data['detail'])

    def test_should_let_only_owners_and_admins_publish(self) -> None:
        self._save('1.0.0')
        member = make_user('billing@example.com')
        make_manager(self.workspace, user=member, role=ManagerRole.BILLING)

        with self.assertRaisesMessage(AppRefused, "Only owners and admins can change an app's code"):
            AppPublishing().start(user=member, app=self.app, version='1.0.1')

    def test_should_say_why_when_the_uploads_checks_or_the_build_turn_it_down(self) -> None:
        self._save('1.0.0')

        saved = AppSourceHistory.latest(self.app)

        refused = self._run('1.0.1', bundled_version='1.0.0')
        failed = self._run('1.0.2', fails="The app couldn't be built: ui/main.tsx has an error.")

        self.assertEqual(refused.state, AppPublishState.REFUSED)
        self.assertIn('gives acme.roadmap 1.0.0, not acme.roadmap 1.0.1', refused.message)
        self.assertEqual(
            (failed.state, failed.message),
            (AppPublishState.FAILED, "The app couldn't be built: ui/main.tsx has an error."),
        )
        self.assertEqual(AppInstallation.objects.get(app=self.app).version.version, '1.0.0')
        self.assertEqual(list(self.app.sources.all()), [saved])
        self.assertEqual(self.client.get(self.url).data['saved'], '1.0.0')

    def test_should_refuse_a_bundle_of_another_app_before_writing_anything(self) -> None:
        self._save('1.0.0')

        with patch('apps.studio_apps.services.bundle_publisher.BundlePublisher._write_screens') as written:
            refused = self._run('1.0.1', bundled_id='acme.other')

        self.assertEqual(refused.state, AppPublishState.REFUSED)
        self.assertIn('gives acme.other 1.0.1, not acme.roadmap 1.0.1', refused.message)
        written.assert_not_called()
        self.assertFalse(App.objects.filter(key='acme.other').exists())

    def test_should_build_the_save_publish_was_pressed_on_and_refuse_when_a_newer_came_in(self) -> None:
        self._save('1.0.0')
        publish = AppPublishing().start(user=self.admin, app=self.app, version='1.0.1')
        newer = self._save('1.0.4')

        moved = self._build(publish)

        self.assertEqual((moved.state, moved.message[:24]), (AppPublishState.REFUSED, 'A newer save came in whi'))
        self.assertEqual(AppSourceHistory.latest(self.app), newer)
        self.assertEqual(AppInstallation.objects.get(app=self.app).version.version, '1.0.0')

    def test_should_free_publish_when_the_queue_refuses_it_or_its_worker_is_gone(self) -> None:
        self._save('1.0.0')
        with (
            patch('apps.studio_apps.tasks.publish_app.delay', side_effect=OSError('broker down')),
            self.captureOnCommitCallbacks(execute=True),
        ):
            unqueued = AppPublishing().start(user=self.admin, app=self.app, version='1.0.1')
        unqueued.refresh_from_db()
        abandoned = AppPublishing().start(user=self.admin, app=self.app, version='1.0.1')
        AppPublish.objects.filter(pk=abandoned.pk).update(created_at=timezone.now() - timedelta(minutes=30))

        again = AppPublishing().start(user=self.admin, app=self.app, version='1.0.1')

        abandoned.refresh_from_db()
        self.assertEqual(unqueued.state, AppPublishState.FAILED)
        self.assertEqual(abandoned.state, AppPublishState.FAILED)
        self.assertEqual(again.state, AppPublishState.BUILDING)

    def test_should_show_an_abandoned_publish_as_ended_so_the_dialog_can_publish_again(self) -> None:
        self._save('1.0.0')
        abandoned = AppPublishing().start(user=self.admin, app=self.app, version='1.0.1')
        AppPublish.objects.filter(pk=abandoned.pk).update(created_at=timezone.now() - timedelta(minutes=30))

        plan = self.client.get(self.url).data
        with patch('apps.studio_apps.tasks.publish_app.delay'), self.captureOnCommitCallbacks(execute=True):
            retried = self.client.post(self.url, {'version': plan['suggested']}, format='json')

        self.assertEqual((plan['latest']['state'], plan['can_publish']), (AppPublishState.FAILED, True))
        self.assertEqual(retried.status_code, 202, retried.content)

    def test_should_never_install_from_a_worker_whose_attempt_was_given_up_on(self) -> None:
        self._save('1.0.0')
        slow = AppPublishing().start(user=self.admin, app=self.app, version='1.0.1')
        replaced = []

        def given_up_on() -> None:
            AppPublish.objects.filter(pk=slow.pk).update(started_at=timezone.now() - timedelta(minutes=30))
            replaced.append(AppPublishing().start(user=self.admin, app=self.app, version='1.0.2'))

        late = self._build(slow, on_bundle=given_up_on)

        replaced[0].refresh_from_db()
        self.assertEqual((late.state, late.message[:24]), (AppPublishState.FAILED, 'Publishing stopped befor'))
        self.assertEqual(replaced[0].state, AppPublishState.BUILDING)
        self.assertEqual(AppInstallation.objects.get(app=self.app).version.version, '1.0.0')
        self.assertEqual(self.app.sources.count(), 1)

    def test_should_do_nothing_with_an_attempt_that_ended_while_it_waited(self) -> None:
        self._save('1.0.0')
        queued = AppPublishing().start(user=self.admin, app=self.app, version='1.0.1')
        AppPublish.objects.filter(pk=queued.pk).update(created_at=timezone.now() - timedelta(minutes=30))
        AppPublishing().plan(user=self.admin, app=self.app)

        late = self._build(queued)

        self.assertEqual((late.state, late.started_at), (AppPublishState.FAILED, None))
        self.assertEqual(AppInstallation.objects.get(app=self.app).version.version, '1.0.0')

    def test_should_leave_an_attempt_a_worker_took_up_after_it_was_read_as_abandoned(self) -> None:
        self._save('1.0.0')
        queued = AppPublishing().start(user=self.admin, app=self.app, version='1.0.1')
        AppPublish.objects.filter(pk=queued.pk).update(created_at=timezone.now() - timedelta(minutes=30))

        def claimed_meanwhile(*_args, **_kwargs) -> None:
            AppPublish.objects.filter(pk=queued.pk).update(started_at=timezone.now())

        with patch('apps.studio_apps.publishing.app_publishing.logger.warning', side_effect=claimed_meanwhile):
            AppPublishing().end_abandoned(self.app)

        queued.refresh_from_db()
        self.assertEqual(queued.state, AppPublishState.BUILDING)

    def test_should_check_back_when_a_publish_would_expire_and_tell_an_open_dialog_it_ended(self) -> None:
        from apps.studio_apps.tasks import end_abandoned_publishes

        self._save('1.0.0')
        with (
            patch('apps.studio_apps.tasks.publish_app.delay'),
            patch('apps.studio_apps.tasks.end_abandoned_publishes.apply_async') as check_back,
            self.captureOnCommitCallbacks(execute=True),
        ):
            publish = AppPublishing().start(user=self.admin, app=self.app, version='1.0.1')
        AppPublish.objects.filter(pk=publish.pk).update(created_at=timezone.now() - timedelta(minutes=21))

        with (
            patch('apps.studio_apps.publishing.app_publish_news.AppPublishNews.changed') as told,
            self.captureOnCommitCallbacks(execute=True),
        ):
            end_abandoned_publishes(app_id=str(self.app.pk))

        publish.refresh_from_db()
        self.assertEqual(check_back.call_args.kwargs, {'kwargs': {'app_id': str(self.app.pk)}, 'countdown': 1260.0})
        self.assertEqual(publish.state, AppPublishState.FAILED)
        self.assertEqual(told.call_args.args[0].state, AppPublishState.FAILED)
