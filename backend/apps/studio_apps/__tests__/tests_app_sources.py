"""An app's source kept in Studio: archives put straight into the bucket, the last 20 saves and every published
version's kept, an older one restored as the newest, and each downloaded as a zip."""

from __future__ import annotations

from unittest.mock import patch

from django.db import transaction

from apps.organizations.__tests__.factories import make_manager, make_user
from apps.organizations.enums import ManagerRole
from apps.studio_apps.__tests__._app_upload_test_case import AppUploadTestCase
from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import App, AppInstallation, AppSource
from apps.studio_apps.sources import AppSourceHistory
from apps.studio_apps.sources.app_source_history import KEPT
from apps.uploads.enums import UploadPurpose
from apps.uploads.exceptions import UploadRefused
from apps.uploads.models import Upload
from apps.uploads.services.upload_grants import UploadGrants


class AppSourceTests(AppUploadTestCase):
    def setUp(self) -> None:
        super().setUp()
        self._publish(bundle_zip(manifest()))
        self.installation = AppInstallation.objects.select_related('app').get(app__key='acme.roadmap')
        self.app = self.installation.app
        self.history = AppSourceHistory(bucket=self.bucket)
        self.base = f'/api/organizations/{self.workspace.pk}/apps/sources/{self.app.pk}/'
        patcher = patch('apps.studio_apps.sources.app_source_history.Bucket', return_value=self.bucket)
        patcher.start()
        self.addCleanup(patcher.stop)

    def _grant(self, size: int = 100, *, user=None, app=None):
        return UploadGrants(bucket=self.bucket).grant(
            user=user or self.admin,
            purpose=UploadPurpose.APP_SOURCE,
            owner_id=str((app or self.app).pk),
            name='source.zip',
            content_type='application/zip',
            size=size,
        )

    def _save(self, size: int = 100) -> AppSource:
        granted = self._grant(size)
        self.bucket.arrive(granted.upload.key, size=size, content_type='application/zip')
        return self.history.save(user=self.admin, app=self.app, upload_id=str(granted.upload.pk))

    def test_should_save_an_archive_put_in_the_bucket_and_list_the_newest_first(self) -> None:
        first = self._save(100)
        newest = self._save(200)

        response = self.client.get(self.base)

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(
            [(row['id'], row['size']) for row in response.data['results']],
            [(str(newest.pk), 200), (str(first.pk), 100)],
        )
        self.assertEqual(AppSourceHistory.latest(self.app), newest)

    def test_should_keep_the_archive_as_the_workspaces_once_saved_and_let_its_grant_go(self) -> None:
        saved = self._save()

        self.assertFalse(Upload.objects.filter(key=saved.key).exists())
        self.assertIn(saved.key, self.bucket.objects)

    def test_should_refuse_a_save_whose_archive_never_arrived(self) -> None:
        granted = self._grant()

        with self.assertRaisesMessage(AppRefused, 'did not finish uploading'):
            self.history.save(user=self.admin, app=self.app, upload_id=str(granted.upload.pk))
        self.assertFalse(AppSource.objects.exists())

    def test_should_refuse_someone_who_does_not_manage_the_workspaces_apps(self) -> None:
        member = make_user('member@example.com')
        make_manager(self.workspace, user=member, role=ManagerRole.BILLING)

        with self.assertRaisesMessage(UploadRefused, 'Only owners and admins'):
            self._grant(user=member)
        self.client.force_authenticate(member)
        self.assertEqual(self.client.get(self.base).status_code, 403)

    def test_should_refuse_a_built_in_app(self) -> None:
        built_in, _ = App.objects.get_or_create(key='studio.tickets', defaults={'is_built_in': True})

        with self.assertRaisesMessage(UploadRefused, 'not kept in Studio'):
            self._grant(app=built_in)

    def test_should_keep_the_last_saves_and_any_a_version_keeps_and_remove_the_rest_with_their_archives(self) -> None:
        published = self._save()
        self.app.versions.update(source=published)
        dropped = self._save()
        with self.captureOnCommitCallbacks(execute=True):
            for _ in range(KEPT):
                self._save()

        kept = set(AppSource.objects.filter(app=self.app).values_list('pk', flat=True))
        self.assertEqual(len(kept), KEPT + 1)
        self.assertIn(published.pk, kept)
        self.assertNotIn(dropped.pk, kept)
        self.assertIn(dropped.key, self.bucket.deleted)

    def test_should_remove_old_archives_only_once_the_save_commits(self) -> None:
        oldest = self._save()
        for _ in range(KEPT - 1):
            self._save()

        with self.captureOnCommitCallbacks(execute=True), self.assertRaises(RuntimeError):
            with transaction.atomic():
                self._save()
                raise RuntimeError('the publish around it failed')

        self.assertTrue(AppSource.objects.filter(pk=oldest.pk).exists())
        self.assertNotIn(oldest.key, self.bucket.deleted)

    def test_should_restore_an_older_save_as_the_newest_and_keep_its_archive_while_a_save_uses_it(self) -> None:
        older = self._save(100)
        self._save(200)

        response = self.client.post(f'{self.base}{older.pk}/restore/')

        self.assertEqual(response.status_code, 201, response.content)
        restored = AppSourceHistory.latest(self.app)
        self.assertEqual((restored.key, restored.restored_from_id), (older.key, older.pk))
        with self.captureOnCommitCallbacks(execute=True):
            for _ in range(KEPT - 1):
                self._save()
        self.assertFalse(AppSource.objects.filter(pk=older.pk).exists())
        self.assertNotIn(older.key, self.bucket.deleted)

    def test_should_give_a_link_that_downloads_a_save_as_a_zip_named_for_the_app(self) -> None:
        saved = self._save()

        response = self.client.get(f'{self.base}{saved.pk}/download/')

        self.assertEqual(response.status_code, 200, response.content)
        self.assertIn(f'as=acme.roadmap-{saved.created_at:%Y%m%d-%H%M%S}.zip', response.data['url'])

    def test_should_not_find_another_apps_save(self) -> None:
        other = App.objects.create(key='acme.other', publisher=self.workspace)
        foreign = AppSource.objects.create(app=other, key='elsewhere.zip', size=1)

        self.assertEqual(self.client.get(f'{self.base}{foreign.pk}/download/').status_code, 404)
