"""A person's CV on their profile: put up straight to the bucket, then set on their account by the upload it went up
as, read for an AI the way an application's CV is, and gone when they take it off or replace it."""

from __future__ import annotations

from unittest.mock import patch

from rest_framework.test import APITestCase

from apps.uploads.__tests__.fakes import FakeBucket
from apps.uploads.models import Upload
from apps.users.models import CustomUser
from apps.users.services import CvText


class ProfileCvTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='dev@example.com', password='x', first_name='Ada')
        self.bucket = FakeBucket()
        for target in ('apps.uploads.services.upload_grants.Bucket', 'apps.uploads.services.file_swap.Bucket'):
            patcher = patch(target, return_value=self.bucket)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.client.force_authenticate(self.user)

    def _upload(self, *, content_type='application/pdf', owner_id=None):
        response = self.client.post('/api/uploads/', {
            'purpose': 'profile_cv', 'owner_id': owner_id or str(self.user.pk),
            'name': 'ada-cv.pdf', 'content_type': content_type, 'size': 2048,
        }, format='json')
        if response.status_code == 201:
            upload = Upload.objects.get(pk=response.data['upload_id'])
            self.bucket.arrive(upload.key, size=2048, content_type=content_type)
        return response

    def _set(self, upload_id):
        return self.client.patch('/api/auth/me/', {'cv_upload_id': upload_id}, format='json')

    def test_should_keep_the_cv_they_put_up_on_their_profile(self) -> None:
        upload_id = self._upload().data['upload_id']

        response = self._set(upload_id)

        self.assertEqual(response.status_code, 200, response.data)
        self.assertIn(Upload.objects.get(pk=upload_id).key, response.data['cv_url'])

    def test_should_remove_the_old_cv_and_what_was_read_from_it_when_a_new_one_replaces_it(self) -> None:
        first = self._upload().data['upload_id']
        self._set(first)
        old_key = Upload.objects.get(pk=first).key
        CustomUser.objects.filter(pk=self.user.pk).update(cv_text='Backend engineer at Acme.')

        self._set(self._upload().data['upload_id'])

        self.assertEqual(self.bucket.deleted, [old_key])
        self.assertFalse(Upload.objects.filter(pk=first).exists())
        self.user.refresh_from_db()
        self.assertEqual(self.user.cv_text, '')

    def test_should_take_the_cv_off_when_asked(self) -> None:
        self._set(self._upload().data['upload_id'])

        response = self._set(None)

        self.assertEqual(response.data['cv_url'], '')

    def test_should_take_only_a_pdf(self) -> None:
        self.assertEqual(self._upload(content_type='image/png').status_code, 400)

    def test_should_refuse_a_cv_for_someone_else(self) -> None:
        other = CustomUser.objects.create_user(email='other@example.com', password='x')

        self.assertEqual(self._upload(owner_id=str(other.pk)).status_code, 400)

    def test_should_keep_the_rest_unchanged_when_the_cv_is_refused(self) -> None:
        response = self.client.patch('/api/auth/me/', {
            'last_name': 'Obi', 'cv_upload_id': '00000000-0000-0000-0000-000000000000',
        }, format='json')

        self.assertEqual((response.status_code, list(response.data)), (400, ['cv_upload_id']))
        self.user.refresh_from_db()
        self.assertEqual(self.user.last_name, '')

    def test_should_read_the_profile_cv_once_and_keep_its_words(self) -> None:
        self._set(self._upload().data['upload_id'])
        self.user.refresh_from_db()

        with patch('apps.users.services.cv_text.CvText._read', return_value='Backend engineer at Acme.') as read:
            self.assertEqual(CvText().of(self.user), 'Backend engineer at Acme.')
            self.user.refresh_from_db()
            self.assertEqual(CvText().of(self.user), 'Backend engineer at Acme.')

        read.assert_called_once()
