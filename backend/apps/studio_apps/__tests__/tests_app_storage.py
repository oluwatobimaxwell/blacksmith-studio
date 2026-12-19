"""What an app's hosted backend keeps in Studio: keys and files of its own installation, within its room, reached
with its container's token, and deleted 30 days after the app is removed."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.test import override_settings
from django.utils import timezone

from apps.studio_apps.__tests__._app_backend_test_case import AppBackendTestCase
from apps.studio_apps.models import AppFile, AppFileState, AppInstallation, AppStorageEntry, InstallationStatus
from apps.studio_apps.storage import AppDataPurger, AppFiles, AppStorage
from apps.uploads.services.bucket import StoredObject

BUCKET = 'apps.studio_apps.storage.app_files.Bucket'


class AppStorageTests(AppBackendTestCase):
    def test_should_keep_read_list_and_delete_a_key(self) -> None:
        client = self._backend_client()

        put = client.put('/api/apps/backend/storage/plans/q1', {'value': {'goals': 3}}, format='json')
        client.put('/api/apps/backend/storage/settings', {'value': 'dark'}, format='json')
        read = client.get('/api/apps/backend/storage/plans/q1')
        listed = client.get('/api/apps/backend/storage/?prefix=plans/')
        deleted = client.delete('/api/apps/backend/storage/plans/q1')

        self.assertEqual(put.status_code, 200, put.content)
        self.assertEqual((read.data['value'], read.data['size']), ({'goals': 3}, len('{"goals":3}')))
        self.assertEqual([each['key'] for each in listed.data['results']], ['plans/q1'])
        self.assertEqual(
            (deleted.status_code, client.get('/api/apps/backend/storage/plans/q1').status_code), (204, 404)
        )

    def test_should_set_a_key_again_in_place(self) -> None:
        client = self._backend_client()

        client.put('/api/apps/backend/storage/count', {'value': 1}, format='json')
        client.put('/api/apps/backend/storage/count', {'value': 2}, format='json')

        self.assertEqual(list(AppStorageEntry.objects.values_list('value', flat=True)), [2])

    def test_should_keep_each_installations_keys_apart(self) -> None:
        AppStorage(self.installation).put('plan', 'mine')
        other = AppInstallation.objects.exclude(pk=self.installation.pk).first()
        AppStorage(other).put('plan', 'theirs')

        response = self._backend_client().get('/api/apps/backend/storage/plan')

        self.assertEqual(response.data['value'], 'mine')

    def test_should_refuse_a_value_past_its_size(self) -> None:
        response = self._backend_client().put(
            '/api/apps/backend/storage/big', {'value': 'x' * (256 * 1024)}, format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('at most 256 KB', response.data['detail'])

    @override_settings(APP_STORAGE_BYTES=20)
    def test_should_refuse_once_the_room_is_full_but_let_a_key_shrink(self) -> None:
        client = self._backend_client()
        client.put('/api/apps/backend/storage/a', {'value': 'x' * 15}, format='json')

        full = client.put('/api/apps/backend/storage/b', {'value': 'x' * 10}, format='json')
        smaller = client.put('/api/apps/backend/storage/a', {'value': 'x'}, format='json')

        self.assertEqual(full.status_code, 400)
        self.assertIn('storage is full', full.data['detail'])
        self.assertEqual(smaller.status_code, 200)

    def test_should_refuse_a_person_or_a_screen(self) -> None:
        client = self._backend_client(self._token())

        self.assertEqual(client.get('/api/apps/backend/storage/').status_code, 401)


class AppFileTests(AppBackendTestCase):
    def test_should_grant_a_link_then_count_the_file_once_it_is_in_the_bucket(self) -> None:
        client = self._backend_client()
        with mock.patch(BUCKET) as bucket:
            bucket.return_value.put_url.return_value = 'https://bucket.example/put'
            bucket.return_value.head.return_value = StoredObject(size=12, content_type='text/csv')
            granted = client.post(
                '/api/apps/backend/files/', {'name': 'plan.csv', 'content_type': 'text/csv', 'size': 12}, format='json'
            )
            file_id = granted.data['file']['id']
            listed_before = client.get('/api/apps/backend/files/').data['results']
            confirmed = client.post(f'/api/apps/backend/files/{file_id}/confirm/')

        self.assertEqual(granted.status_code, 201, granted.content)
        self.assertEqual(granted.data['url'], 'https://bucket.example/put')
        bucket.return_value.put_url.assert_called_once_with(
            f'app_files/{self.installation.pk}/{file_id}', content_type='text/csv', size=12
        )
        self.assertEqual((listed_before, confirmed.data['state']), ([], AppFileState.STORED))

    def test_should_refuse_to_count_a_file_not_put_as_granted(self) -> None:
        with mock.patch(BUCKET) as bucket:
            file, _ = AppFiles(self.installation).grant(name='a.txt', content_type='text/plain', size=5)
            bucket.return_value.head.return_value = StoredObject(size=9, content_type='text/plain')

            response = self._backend_client().post(f'/api/apps/backend/files/{file.pk}/confirm/')

        self.assertEqual(response.status_code, 400)
        self.assertIn('not in the bucket as it was granted', response.data['detail'])

    def test_should_link_to_read_a_stored_file_and_delete_it_from_the_bucket(self) -> None:
        client = self._backend_client()
        with mock.patch(BUCKET) as bucket:
            file, _ = AppFiles(self.installation).grant(name='a.txt', content_type='text/plain', size=5)
            AppFile.objects.filter(pk=file.pk).update(state=AppFileState.STORED)
            bucket.return_value.get_url.return_value = 'https://bucket.example/get'

            read = client.get(f'/api/apps/backend/files/{file.pk}/')
            deleted = client.delete(f'/api/apps/backend/files/{file.pk}/')

        self.assertEqual((read.data['url'], deleted.status_code), ('https://bucket.example/get', 204))
        bucket.return_value.delete.assert_called_once_with(file.key)
        self.assertFalse(AppFile.objects.exists())

    @override_settings(APP_FILE_BYTES=10)
    def test_should_refuse_a_file_past_the_room_left(self) -> None:
        with mock.patch(BUCKET):
            AppFiles(self.installation).grant(name='a.txt', content_type='text/plain', size=8)
            response = self._backend_client().post(
                '/api/apps/backend/files/', {'name': 'b.txt', 'content_type': 'text/plain', 'size': 5}, format='json'
            )

        self.assertEqual(response.status_code, 400)
        self.assertIn('files are full', response.data['detail'])


class AppDataPurgerTests(AppBackendTestCase):
    def test_should_delete_a_removed_apps_data_after_30_days_only(self) -> None:
        AppStorage(self.installation).put('plan', 'mine')
        with mock.patch(BUCKET):
            file, _ = AppFiles(self.installation).grant(name='a.txt', content_type='text/plain', size=5)
        AppFile.objects.filter(pk=file.pk).update(state=AppFileState.STORED)
        bucket = mock.Mock()
        AppInstallation.objects.filter(pk=self.installation.pk).update(
            status=InstallationStatus.REMOVED, removed_at=timezone.now() - timedelta(days=29)
        )

        kept = AppDataPurger(bucket).run()
        AppInstallation.objects.filter(pk=self.installation.pk).update(removed_at=timezone.now() - timedelta(days=31))
        purged = AppDataPurger(bucket).run()

        self.assertEqual((kept, purged), ({'entries': 0, 'files': 0}, {'entries': 1, 'files': 1}))
        bucket.delete.assert_called_once_with(file.key)

    def test_should_sweep_a_file_granted_a_day_ago_and_never_put(self) -> None:
        with mock.patch(BUCKET):
            file, _ = AppFiles(self.installation).grant(name='a.txt', content_type='text/plain', size=5)
        AppFile.objects.filter(pk=file.pk).update(created_at=timezone.now() - timedelta(days=2))

        self.assertEqual(AppDataPurger(mock.Mock()).run(), {'entries': 0, 'files': 1})
