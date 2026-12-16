"""Uploads never attached, swept a day on."""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.sprints.services.__tests__._factories import seed_user

from apps.uploads.enums import UploadPurpose, UploadState
from apps.uploads.models import Upload
from apps.uploads.services import UploadSweep
from apps.uploads.__tests__.fakes import FakeBucket


class UploadSweepTests(TestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.bucket = FakeBucket()

    def _upload(self, name: str, *, expires_in: timedelta, state: str = UploadState.GRANTED) -> Upload:
        return Upload.objects.create(
            user=self.user, purpose=UploadPurpose.QA_EVIDENCE, owner_id='c', key=f'k/{name}', name=name,
            content_type='image/png', size=1, state=state, expires_at=timezone.now() + expires_in,
        )

    def test_should_remove_an_abandoned_upload_and_its_file(self) -> None:
        abandoned = self._upload('old.png', expires_in=-timedelta(minutes=1))

        self.assertEqual(UploadSweep(bucket=self.bucket).run(), 1)

        self.assertEqual(self.bucket.deleted, [abandoned.key])
        self.assertFalse(Upload.objects.exists())

    def test_should_leave_attached_and_recent_uploads(self) -> None:
        self._upload('kept.png', expires_in=-timedelta(minutes=1), state=UploadState.ATTACHED)
        self._upload('fresh.png', expires_in=timedelta(hours=1))

        self.assertEqual(UploadSweep(bucket=self.bucket).run(), 0)
        self.assertEqual(Upload.objects.count(), 2)

    def test_should_keep_the_row_when_the_file_would_not_go(self) -> None:
        self._upload('stuck.png', expires_in=-timedelta(minutes=1))
        self.bucket.refuse_delete = True

        self.assertEqual(UploadSweep(bucket=self.bucket).run(), 0)
        self.assertEqual(Upload.objects.count(), 1)
