"""A project's base: built from its default branch, kept in the bucket, and
what a ticket's first box starts from."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.test import TestCase
from django.utils import timezone

from services.developer.container import ContainerError
from utils.secret_box import SecretBox

from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import ProjectBase, Sandbox
from apps.sandboxes.services import ProjectBases, SandboxService
from apps.sandboxes.services.archive_bucket import ArchiveBucket
from apps.sandboxes.__tests__._factories import FakeArchiveBucket, FakeBox, FakeEngine, seed_task


class _Bases(TestCase):
    def setUp(self) -> None:
        self.task = seed_task()
        self.project = self.task.sprint.project
        self.box = FakeBox()
        self.engine = FakeEngine()
        self.bucket = FakeArchiveBucket()
        for target, value in (
            ((SandboxService, 'attach'), self.box),
            ((ArchiveBucket, 'configured'), True),
        ):
            patcher = patch.object(*target, return_value=value)
            patcher.start()
            self.addCleanup(patcher.stop)
        over = patch('services.developer.container.AgentSandbox.over', return_value=self.box)
        over.start()
        self.addCleanup(over.stop)
        self.bases = ProjectBases(engine=self.engine, bucket=self.bucket)

    def built(self, sha: str = 'oldsha') -> ProjectBase:
        return ProjectBase.objects.create(
            project=self.project, branch='main', sha=sha,
            archive_secret=SecretBox.default().seal('a2V5'), built_at=timezone.now(),
        )


class BuildTests(_Bases):
    def setUp(self) -> None:
        super().setUp()
        # The box's volume, as the launcher would report it once installed.
        self.engine.disks = lambda: {str(record.pk): 1024 for record in Sandbox.objects.all()}

    def test_should_install_the_dependencies_and_keep_the_base_in_the_bucket(self) -> None:
        built = self.bases.build(self.project)

        base = ProjectBase.objects.get(project=self.project)
        self.assertTrue(built)
        self.assertEqual((base.branch, base.sha, base.bytes), ('main', 'basesha', 1024))
        self.assertEqual(self.box.dependencies_installed, 1)
        self.assertEqual(self.bucket.completed[0][0], base.object_key)

    def test_should_replace_the_last_base_when_the_branch_moved(self) -> None:
        old = self.built().object_key

        self.bases.build(self.project)

        self.assertIn(old, self.bucket.deleted)

    def test_should_build_nothing_when_the_branch_has_not_moved(self) -> None:
        self.built(sha='basesha')

        self.assertFalse(self.bases.build(self.project))
        self.assertFalse(hasattr(self.box, 'dependencies_installed'))
        self.assertEqual(self.bucket.completed, [])

    def test_should_start_no_box_when_github_says_the_branch_has_not_moved(self) -> None:
        from apps.previews.services.source import PreviewSource
        from apps.previews.services.source.source_commit import SourceCommit

        self.built(sha='headsha')
        with patch.object(PreviewSource, 'head', return_value=SourceCommit(sha='headsha', branch='main', message='', author='')), \
                patch.object(SandboxService, 'acquire') as acquire:
            self.assertFalse(self.bases.build(self.project))

        acquire.assert_not_called()

    def test_should_build_when_github_cannot_be_asked(self) -> None:
        from apps.previews.services.errors import SourceUnavailable
        from apps.previews.services.source import PreviewSource

        self.built()
        with patch.object(PreviewSource, 'head', side_effect=SourceUnavailable()):
            self.assertTrue(self.bases.build(self.project))

    def test_should_keep_the_last_base_when_a_build_fails(self) -> None:
        self.built()
        self.engine.archive_fails = ContainerError('bucket down')

        self.assertFalse(self.bases.build(self.project))
        self.assertEqual(ProjectBase.objects.get(project=self.project).sha, 'oldsha')

    def test_should_leave_no_box_behind(self) -> None:
        self.bases.build(self.project)

        self.assertFalse(Sandbox.objects.exclude(state__in=[SandboxState.FINISHED, SandboxState.FAILED]).exists())


class AskTests(_Bases):
    def test_should_ask_for_a_build_at_most_daily(self) -> None:
        with self.captureOnCommitCallbacks(execute=False):
            first = self.bases.ask(self.project.pk)
            second = self.bases.ask(self.project.pk)

        self.assertEqual((first, second), (True, False))

    def test_should_ask_again_after_a_day(self) -> None:
        ProjectBase.objects.create(project=self.project, checked_at=timezone.now() - timedelta(days=2))

        with self.captureOnCommitCallbacks(execute=False):
            self.assertTrue(self.bases.ask(self.project.pk))

    def test_should_ask_for_nothing_without_a_bucket(self) -> None:
        with patch.object(ArchiveBucket, 'configured', return_value=False):
            self.assertFalse(self.bases.ask(self.project.pk))
        self.assertFalse(ProjectBase.objects.exists())


class StartTests(_Bases):
    def acquire(self):
        return SandboxService().acquire(subject=self.task, kind='implement')

    def test_should_start_a_fresh_box_from_the_base_on_the_default_branch_as_it_is_now(self) -> None:
        base = self.built()

        with patch.object(ProjectBases, 'restore', return_value=base) as restore:
            self.acquire()

        restore.assert_called_once()
        self.assertEqual(self.box.started_on, 'main')

    def test_should_clone_when_the_base_will_not_do(self) -> None:
        base = self.built()

        def refuse(branch: str) -> None:
            raise ContainerError('no such branch')

        self.box.start_on = refuse
        with patch.object(ProjectBases, 'restore', return_value=base), \
                patch('services.developer.container.ContainerEngine.default', return_value=self.engine), \
                patch('services.developer.container.AgentSandbox.discard_for'):
            operation, _ = self.acquire()

        self.assertEqual(operation.sandbox.state, SandboxState.READY)
        self.assertEqual(self.engine.removed_disks, [str(operation.sandbox_id)])

    def test_should_restore_the_base_into_the_new_box_s_volume(self) -> None:
        base = self.built()
        record = Sandbox.objects.create(project=self.project, task=self.task, state=SandboxState.PENDING)

        self.assertEqual(self.bases.restore(record), base)
        self.assertEqual(self.engine.restored[0], str(record.pk))

    def test_should_clone_when_the_base_cannot_be_downloaded(self) -> None:
        self.built()
        self.engine.restore_fails = ContainerError('bucket down')
        record = Sandbox.objects.create(project=self.project, task=self.task, state=SandboxState.PENDING)

        self.assertIsNone(self.bases.restore(record))


class ExpireTests(_Bases):
    def test_should_forget_a_base_nobody_started_from_in_a_month(self) -> None:
        base = self.built()
        ProjectBase.objects.filter(pk=base.pk).update(checked_at=timezone.now() - timedelta(days=31))

        self.assertEqual(self.bases.expire(), 1)
        self.assertEqual(self.bucket.deleted, [base.object_key])
        self.assertFalse(ProjectBase.objects.exists())
