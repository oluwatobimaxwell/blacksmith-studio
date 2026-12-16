"""Moving a suspended sandbox's work to the bucket and back.

One copy at a time: the volume goes once the bucket holds the archive, and a
failed move leaves the box where it was.
"""

from __future__ import annotations

import base64

from django.test import TestCase

from services.developer.container import ContainerError
from utils.secret_box import SecretBox

from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services import SandboxArchives
from apps.sandboxes.services.archive_transfer import PART_BYTES
from apps.sandboxes.__tests__._factories import FakeArchiveBucket, FakeEngine, seed_task


class _Archives(TestCase):
    def setUp(self) -> None:
        task = seed_task()
        self.record = Sandbox.objects.create(project=task.sprint.project, task=task, state=SandboxState.ARCHIVING)
        self.ref = str(self.record.pk)
        self.engine = FakeEngine(disks={self.ref: 3 * PART_BYTES})
        self.bucket = FakeArchiveBucket()
        self.archives = SandboxArchives(engine=self.engine, bucket=self.bucket)


class ArchiveTests(_Archives):
    def test_should_keep_the_work_in_the_bucket_only(self) -> None:
        moved = self.archives.archive(self.record)

        self.record.refresh_from_db()
        self.assertTrue(moved)
        self.assertEqual(self.record.state, SandboxState.ARCHIVED)
        self.assertEqual(self.bucket.completed, [(SandboxArchives.object_key(self.record), ['"etag-1"'])])
        self.assertEqual(self.engine.removed_disks, [self.ref])

    def test_should_seal_each_archive_with_its_own_key(self) -> None:
        self.archives.archive(self.record)

        self.record.refresh_from_db()
        _, _, key, _ = self.engine.archived
        self.assertEqual(base64.b64decode(SecretBox.default().open(self.record.archive_secret)), key)
        self.assertNotIn(base64.b64encode(key).decode(), self.record.archive_secret)

    def test_should_sign_enough_parts_for_the_volume(self) -> None:
        self.archives.archive(self.record)

        _, parts, _, part_bytes = self.engine.archived
        self.assertEqual(part_bytes, PART_BYTES)
        self.assertGreaterEqual(parts * PART_BYTES, 3.3 * PART_BYTES)

    def test_should_leave_the_box_suspended_when_the_upload_fails(self) -> None:
        self.engine.archive_fails = ContainerError('bucket down')

        moved = self.archives.archive(self.record)

        self.record.refresh_from_db()
        self.assertFalse(moved)
        self.assertEqual(self.record.state, SandboxState.SUSPENDED)
        self.assertEqual(self.bucket.aborted, [SandboxArchives.object_key(self.record)])
        self.assertEqual(self.engine.removed_disks, [])

    def test_should_delete_an_archive_whose_box_was_discarded_while_it_moved(self) -> None:
        Sandbox.objects.filter(pk=self.record.pk).update(state=SandboxState.FINISHED)

        moved = self.archives.archive(self.record)

        self.assertFalse(moved)
        self.assertEqual(self.bucket.deleted, [SandboxArchives.object_key(self.record)])

    def test_should_not_archive_a_box_with_no_volume(self) -> None:
        self.engine.disks_standing = {}

        moved = self.archives.archive(self.record)

        self.record.refresh_from_db()
        self.assertFalse(moved)
        self.assertEqual(self.record.state, SandboxState.SUSPENDED)


class RestoreTests(_Archives):
    def test_should_bring_the_work_back_with_its_key(self) -> None:
        self.archives.archive(self.record)
        self.record.refresh_from_db()

        self.archives.restore(self.record)

        self.assertEqual(self.engine.restored, [self.ref])

    def test_should_forget_the_archive_and_its_key(self) -> None:
        self.archives.archive(self.record)
        self.record.refresh_from_db()

        self.archives.forget(self.record)

        self.record.refresh_from_db()
        self.assertEqual((self.record.archive_secret, self.record.archived_at), ('', None))
        self.assertEqual(self.bucket.deleted, [SandboxArchives.object_key(self.record)])
