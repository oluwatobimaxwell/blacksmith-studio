"""Attaching uploads: nothing the browser says is taken on trust."""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.sprints.services.__tests__._factories import seed_user

from apps.uploads.enums import UploadPurpose, UploadState
from apps.uploads.exceptions import UploadRefused
from apps.uploads.models import Upload
from apps.uploads.services import UploadAttach
from apps.uploads.__tests__.fakes import FakeBucket


class UploadAttachTests(TestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.bucket = FakeBucket()
        self.attach = UploadAttach(bucket=self.bucket)

    def _upload(self, name: str = 'a.png', *, arrived: bool = True, **over) -> Upload:
        fields = {
            'user': self.user, 'purpose': UploadPurpose.QA_EVIDENCE, 'owner_id': 'case-1', 'key': f'k/{name}',
            'name': name, 'content_type': 'image/png', 'size': 10, 'expires_at': timezone.now() + timedelta(days=1),
            **over,
        }
        upload = Upload.objects.create(**fields)
        if arrived:
            self.bucket.arrive(upload.key, size=10, content_type='image/png')
        return upload

    def _take(self, *uploads: Upload, user=None, owner_id: str = 'case-1'):
        return self.attach.take(
            user=user or self.user, purpose=UploadPurpose.QA_EVIDENCE, owner_id=owner_id,
            upload_ids=[str(upload.pk) for upload in uploads],
        )

    def test_should_attach_what_arrived_as_granted(self) -> None:
        first, second = self._upload('a.png'), self._upload('b.png')

        taken = self._take(first, second)

        self.assertEqual([upload.name for upload in taken], ['a.png', 'b.png'])
        self.assertEqual(set(Upload.objects.values_list('state', flat=True)), {UploadState.ATTACHED})

    def test_should_take_a_type_the_bucket_added_a_charset_to(self) -> None:
        upload = self._upload('log.txt', arrived=False, content_type='text/plain')
        self.bucket.arrive(upload.key, size=10, content_type='text/plain; charset=UTF-8')

        self.assertEqual(len(self._take(upload)), 1)

    def test_should_refuse_an_upload_that_never_arrived(self) -> None:
        with self.assertRaisesMessage(UploadRefused, 'a.png did not finish uploading'):
            self._take(self._upload(arrived=False))

    def test_should_refuse_a_file_other_than_the_one_granted(self) -> None:
        upload = self._upload(arrived=False)
        self.bucket.arrive(upload.key, size=99, content_type='image/png')

        with self.assertRaisesMessage(UploadRefused, 'not the file that was started'):
            self._take(upload)

    def test_should_refuse_someone_elses_upload(self) -> None:
        with self.assertRaisesMessage(UploadRefused, 'not uploaded for this'):
            self._take(self._upload(), user=seed_user('other@example.com'))

    def test_should_refuse_an_upload_for_another_record(self) -> None:
        with self.assertRaisesMessage(UploadRefused, 'not uploaded for this'):
            self._take(self._upload(), owner_id='case-2')

    def test_should_refuse_attaching_twice(self) -> None:
        upload = self._upload()
        self._take(upload)

        with self.assertRaisesMessage(UploadRefused, 'already attached'):
            self._take(upload)

    def test_should_attach_none_when_one_is_refused(self) -> None:
        good, missing = self._upload('a.png'), self._upload('b.png', arrived=False)

        with self.assertRaises(UploadRefused):
            self._take(good, missing)

        self.assertEqual(Upload.objects.get(pk=good.pk).state, UploadState.GRANTED)

    def test_should_refuse_more_files_than_the_purpose_takes(self) -> None:
        uploads = [self._upload(f'{index}.png') for index in range(6)]

        with self.assertRaisesMessage(UploadRefused, 'at most 5 files'):
            self._take(*uploads)
