"""Behaviour for `CodebaseAccessService` + the three view actions.

Service tests cover the status composition matrix (each gate
on/off) and the rebuild side-effect. View tests cover the HTTP
shape + cross-tenant isolation. Probe is exercised via the live
ListDirTool — we point the workspace root at a tempdir, lay down
a fake clone, and assert the entries land on the wire.
"""

from __future__ import annotations

import os
import tempfile
from datetime import timedelta
from pathlib import Path
from unittest.mock import patch

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.projects.models.project_codebase_snapshot import (
    ProjectCodebaseSnapshot,
    SnapshotStatus,
)
from apps.projects.services import CodebaseAccessService
from apps.users.models import CustomUser


def _seed(email: str = 'owner@example.com') -> tuple[CustomUser, Project]:
    user = CustomUser.objects.create_user(
        email=email, password='x', first_name='O',
    )
    project = Project.objects.create(
        user=user, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    return user, project


class CodebaseAccessStatusTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.service = CodebaseAccessService()

    def _status(self):
        return self.service.status(project=self.project, user=self.user)

    def test_should_report_all_gates_off_for_bare_project(self) -> None:
        s = self._status()
        self.assertFalse(s.repo_linked)
        self.assertFalse(s.app_installed)
        self.assertEqual(s.snapshot_state, 'missing')
        self.assertIsNone(s.captured_at)
        self.assertEqual(s.commit_sha, '')
        self.assertEqual(s.branch, '')
        self.assertEqual(s.failure_reason, '')
        self.assertFalse(s.is_ready)

    def test_should_mark_repo_linked_and_app_installed(self) -> None:
        self.project.repo_full_name = 'o/atlas'
        self.project.github_installation_id = 42
        self.project.save(update_fields=[
            'repo_full_name', 'github_installation_id',
        ])
        s = self._status()
        self.assertTrue(s.repo_linked)
        self.assertTrue(s.app_installed)

    def test_should_surface_snapshot_state_and_metadata(self) -> None:
        captured = timezone.now() - timedelta(minutes=10)
        ProjectCodebaseSnapshot.objects.create(
            project=self.project,
            status=SnapshotStatus.READY,
            captured_at=captured,
            commit_sha='abc1234',
            branch='main',
        )
        s = self._status()
        self.assertEqual(s.snapshot_state, 'ready')
        self.assertEqual(s.captured_at, captured)
        self.assertEqual(s.commit_sha, 'abc1234')
        self.assertEqual(s.branch, 'main')

    def test_should_answer_a_blank_branch_for_an_older_snapshot(self) -> None:
        # Every snapshot taken before the field existed has one, and
        # the page has to read that as "unknown" rather than showing
        # an empty chip where a branch name goes.
        ProjectCodebaseSnapshot.objects.create(
            project=self.project,
            status=SnapshotStatus.READY,
            commit_sha='abc1234',
        )

        self.assertEqual(self._status().branch, '')

    def test_should_surface_failure_reason_on_failed_snapshot(self) -> None:
        ProjectCodebaseSnapshot.objects.create(
            project=self.project,
            status=SnapshotStatus.FAILED,
            failure_reason='No GitHub connection.',
        )
        s = self._status()
        self.assertEqual(s.snapshot_state, 'failed')
        self.assertEqual(s.failure_reason, 'No GitHub connection.')
        self.assertFalse(s.is_ready)

    def test_should_be_ready_only_when_every_gate_green(self) -> None:
        self.project.repo_full_name = 'o/atlas'
        self.project.github_installation_id = 42
        self.project.save(update_fields=[
            'repo_full_name', 'github_installation_id',
        ])
        ProjectCodebaseSnapshot.objects.create(
            project=self.project,
            status=SnapshotStatus.READY,
            captured_at=timezone.now(),
            commit_sha='abc1234',
        )
        self.assertTrue(self._status().is_ready)


class CodebaseAccessRebuildTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.service = CodebaseAccessService()

    @patch('apps.ai.tasks.build_sandbox.run_sandbox_build.delay')
    def test_should_create_pending_snapshot_and_enqueue(self, delay) -> None:
        self.service.queue_rebuild(project=self.project)
        snapshot = ProjectCodebaseSnapshot.objects.get(project=self.project)
        self.assertEqual(snapshot.status, SnapshotStatus.PENDING)
        delay.assert_called_once_with(
            str(self.project.id), triggered_by_user_id=None,
        )

    @patch('apps.ai.tasks.build_sandbox.run_sandbox_build.delay')
    def test_should_reset_failed_snapshot_to_pending(self, delay) -> None:
        ProjectCodebaseSnapshot.objects.create(
            project=self.project,
            status=SnapshotStatus.FAILED,
            failure_reason='Old failure.',
        )
        self.service.queue_rebuild(project=self.project)
        snapshot = ProjectCodebaseSnapshot.objects.get(project=self.project)
        self.assertEqual(snapshot.status, SnapshotStatus.PENDING)
        self.assertEqual(snapshot.failure_reason, '')
        delay.assert_called_once()

    @patch('apps.ai.tasks.build_sandbox.run_sandbox_build.delay')
    def test_should_owe_a_failed_first_commit_again(self, delay) -> None:
        from apps.scaffolds.models import ProjectScaffold, ScaffoldState

        scaffold = ProjectScaffold.objects.create(
            project=self.project,
            project_type='fullstack',
            scaffold_state=ScaffoldState.FAILED,
            scaffold_error='scaffold_failed',
        )

        self.service.queue_rebuild(project=self.project)

        scaffold.refresh_from_db()
        self.assertEqual(scaffold.scaffold_state, ScaffoldState.PENDING)

    @patch('apps.ai.tasks.build_sandbox.run_sandbox_build.delay')
    def test_should_stamp_task_id_on_snapshot(self, delay) -> None:
        # Celery's `.delay(...)` returns an `AsyncResult` whose `.id`
        # is the task id — we mirror that on the mock so the service
        # can pick it up. Storing the id is what lets `cancel_rebuild`
        # revoke the underlying worker.
        delay.return_value.id = 'task-xyz'
        self.service.queue_rebuild(project=self.project)
        snapshot = ProjectCodebaseSnapshot.objects.get(project=self.project)
        self.assertEqual(snapshot.task_id, 'task-xyz')


class SandboxBuildFailureTests(TestCase):
    """What a build that did not finish writes on the row.

    `failure_reason` is rendered verbatim in three places — the setup
    step, the project banner, the settings panel — so it is copy, and
    the task used to fill it with whichever exception reached the
    handler.
    """

    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.project.repo_full_name = 'octo/repo'
        self.project.github_installation_id = 42
        self.project.save(
            update_fields=['repo_full_name', 'github_installation_id'],
        )

    def _run_with(self, failure: Exception) -> str:
        from apps.ai.tasks.build_sandbox import run_sandbox_build

        with patch(
            'services.developer.ProjectSandboxDev', side_effect=failure,
        ):
            self.assertFalse(run_sandbox_build(str(self.project.id)))
        return ProjectCodebaseSnapshot.objects.get(
            project=self.project,
        ).failure_reason

    def test_should_pass_on_a_reason_that_was_written_to_be_read(
        self,
    ) -> None:
        from services.developer import RepoUnavailable

        reason = self._run_with(
            RepoUnavailable('We could not reach octo/repo on GitHub.'),
        )

        self.assertEqual(reason, 'We could not reach octo/repo on GitHub.')

    def test_should_stay_failed_while_the_starter_code_is_not_written(self) -> None:
        from apps.ai.tasks.build_sandbox import run_sandbox_build
        from apps.scaffolds.models import ProjectScaffold, ScaffoldState

        ProjectScaffold.objects.create(
            project=self.project, project_type='fullstack', scaffold_state=ScaffoldState.FAILED,
        )

        with patch('services.developer.ProjectSandboxDev') as dev:
            self.assertFalse(run_sandbox_build(str(self.project.id)))

        dev.assert_not_called()
        self.assertEqual(
            ProjectCodebaseSnapshot.objects.get(project=self.project).status, SnapshotStatus.FAILED,
        )

    def test_should_keep_our_own_exceptions_off_the_row(self) -> None:
        reason = self._run_with(
            AttributeError("'NoneType' object has no attribute 'sync'"),
        )

        self.assertNotIn('NoneType', reason)
        self.assertNotIn('attribute', reason)
        self.assertIn('Something went wrong', reason)


class CodebaseAccessCancelRebuildTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.service = CodebaseAccessService()

    def _snapshot(self, **overrides) -> ProjectCodebaseSnapshot:
        return ProjectCodebaseSnapshot.objects.create(
            project=self.project, **overrides,
        )

    def test_should_flip_pending_snapshot_to_failed(self) -> None:
        self._snapshot(status=SnapshotStatus.PENDING, task_id='task-1')
        with patch('celery.result.AsyncResult') as async_result:
            cancelled = self.service.cancel_rebuild(project=self.project)
        self.assertTrue(cancelled)
        self.project.codebase_snapshot.refresh_from_db()
        snap = self.project.codebase_snapshot
        self.assertEqual(snap.status, SnapshotStatus.FAILED)
        self.assertEqual(snap.failure_reason, 'Cancelled by user.')
        self.assertEqual(snap.task_id, '')
        async_result.assert_called_once_with('task-1')
        async_result.return_value.revoke.assert_called_once_with(
            terminate=True,
        )

    def test_should_let_a_retry_write_the_starter_code(self) -> None:
        from apps.scaffolds.services.scaffold_lock import ScaffoldLock

        self._snapshot(status=SnapshotStatus.PENDING)
        with patch.object(ScaffoldLock, 'clear') as clear:
            self.service.cancel_rebuild(project=self.project)

        clear.assert_called_once_with()

    def test_should_noop_when_snapshot_missing(self) -> None:
        self.assertFalse(self.service.cancel_rebuild(project=self.project))

    def test_should_noop_when_snapshot_not_pending(self) -> None:
        self._snapshot(status=SnapshotStatus.READY)
        self.assertFalse(self.service.cancel_rebuild(project=self.project))

    def test_should_flip_even_when_task_id_missing(self) -> None:
        # A stuck row whose task_id never got stamped (older dispatch,
        # broker hiccup) still deserves a way out.
        self._snapshot(status=SnapshotStatus.PENDING, task_id='')
        self.assertTrue(self.service.cancel_rebuild(project=self.project))
        self.project.codebase_snapshot.refresh_from_db()
        self.assertEqual(
            self.project.codebase_snapshot.status, SnapshotStatus.FAILED,
        )


class CodebaseAccessProbeTests(TestCase):
    """Drive the real ListDirTool by pointing CODEBASE_WORKSPACE at a
    tempdir with a fake clone laid down on disk."""

    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.project.repo_full_name = 'o/atlas'
        # App-install is a hard gate in `CodebaseLocator` — without it
        # the resolver returns `github_app_not_installed` before it
        # even looks for the clone. Every probe test in this class
        # exercises the clone-side branches, so seed the install here.
        self.project.github_installation_id = 42
        self.project.save(update_fields=[
            'repo_full_name', 'github_installation_id',
        ])
        self.service = CodebaseAccessService()

    def _seed_clone(self, root: str) -> None:
        clone = os.path.join(root, str(self.project.id))
        os.makedirs(os.path.join(clone, '.git'))
        os.makedirs(os.path.join(clone, 'src'))
        with open(os.path.join(clone, 'README.md'), 'w') as fh:
            fh.write('# Atlas\n')

    def test_should_return_entries_when_clone_present(self) -> None:
        # Patch _WORKSPACE_ROOT directly rather than reloading the
        # resolver module — `importlib.reload` rebinds the
        # `CodebaseUnavailable` class object, which breaks the
        # `isinstance` check in `list_dir.handle` for the rest of
        # the test run.
        from apps.projects.services import codebase_locator as _resolver
        with tempfile.TemporaryDirectory() as ws:
            self._seed_clone(ws)
            with patch.object(_resolver, '_WORKSPACE_ROOT', Path(ws)):
                result = self.service.probe(
                    project=self.project, user=self.user,
                )
        self.assertTrue(result.ok, msg=f'probe failed: {result.message}')
        names = {e['name'] for e in result.entries}
        self.assertIn('README.md', names)
        self.assertIn('src', names)

    def test_should_return_typed_failure_when_clone_missing(self) -> None:
        from apps.projects.services import codebase_locator as _resolver
        with tempfile.TemporaryDirectory() as ws:
            with patch.object(_resolver, '_WORKSPACE_ROOT', Path(ws)):
                # Stub the staleness kick so the test doesn't enqueue
                # a real refresh as a side effect of the probe.
                with patch.object(
                    _resolver.CodebaseLocator, '_kick_build',
                    lambda project: None,
                ):
                    result = self.service.probe(
                        project=self.project, user=self.user,
                    )
        self.assertFalse(result.ok)
        self.assertEqual(result.reason, 'sandbox_not_built_yet')

    def test_should_return_typed_failure_when_app_not_installed(self) -> None:
        # New guard added when the setup ceremony stopped forcing App
        # install as a wizard step. Without the App, every clone
        # attempt fails with a stale-token error; surface that as an
        # actionable "install the App" reason instead of a
        # try-again-later "sandbox not built yet."
        self.project.github_installation_id = None
        self.project.save(update_fields=['github_installation_id'])

        from apps.projects.services import codebase_locator as _resolver
        with tempfile.TemporaryDirectory() as ws:
            with patch.object(_resolver, '_WORKSPACE_ROOT', Path(ws)):
                with patch.object(
                    _resolver.CodebaseLocator, '_kick_build',
                    lambda project: None,
                ):
                    result = self.service.probe(
                        project=self.project, user=self.user,
                    )
        self.assertFalse(result.ok)
        self.assertEqual(result.reason, 'github_app_not_installed')
        self.assertIn('install', result.message.lower())


class CodebaseAccessViewTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.client.force_authenticate(user=self.user)

    def _url(self, suffix: str = '') -> str:
        base = f'/api/projects/{self.project.id}/codebase-access/'
        return base + suffix

    def test_get_should_return_envelope(self) -> None:
        r = self.client.get(self._url())
        self.assertEqual(r.status_code, 200)
        self.assertEqual(
            set(r.data.keys()),
            {
                'repo_linked', 'app_installed',
                'snapshot_state', 'captured_at', 'commit_sha',
                'branch', 'failure_reason', 'is_ready',
            },
        )

    def test_get_should_404_for_other_users_project(self) -> None:
        intruder = CustomUser.objects.create_user(
            email='other@example.com', password='x',
        )
        self.client.force_authenticate(user=intruder)
        r = self.client.get(self._url())
        self.assertEqual(r.status_code, 404)

    @patch('apps.ai.tasks.build_sandbox.run_sandbox_build.delay')
    def test_rebuild_should_202_and_flip_to_pending(self, delay) -> None:
        r = self.client.post(self._url('rebuild/'))
        self.assertEqual(r.status_code, 202)
        self.assertEqual(r.data['snapshot_state'], 'pending')
        delay.assert_called_once_with(
            str(self.project.id), triggered_by_user_id=self.user.pk,
        )

    def test_cancel_rebuild_should_flip_pending_snapshot_to_failed(
        self,
    ) -> None:
        ProjectCodebaseSnapshot.objects.create(
            project=self.project,
            status=SnapshotStatus.PENDING, task_id='task-1',
        )
        with patch('celery.result.AsyncResult'):
            r = self.client.post(self._url('cancel-rebuild/'))
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['snapshot_state'], 'failed')

    def test_cancel_rebuild_should_409_when_nothing_to_cancel(self) -> None:
        r = self.client.post(self._url('cancel-rebuild/'))
        self.assertEqual(r.status_code, 409)

    def test_probe_should_return_typed_failure_for_unconfigured(self) -> None:
        r = self.client.post(self._url('probe/'))
        self.assertEqual(r.status_code, 200)
        self.assertFalse(r.data['ok'])
        # No repo_full_name → resolver returns no_repo_connected.
        self.assertEqual(r.data['reason'], 'no_repo_connected')


class CodebaseEventsTests(TestCase):
    """The project's tabs hear the checkout move on, so its status and the graph never ask again."""

    def setUp(self) -> None:
        self.user, self.project = _seed()
        patcher = patch('apps.projects.services.codebase_events.RealtimeBus')
        self.bus = patcher.start()
        self.addCleanup(patcher.stop)

    def told(self) -> list[str]:
        return [call.args[1] for call in self.bus.codebase.publish.call_args_list]

    def test_should_tell_the_project_as_its_checkout_moves_on(self) -> None:
        from apps.projects.services.snapshot_record import SnapshotRecord

        record = SnapshotRecord(self.project)
        record.mark_pending(task_id='t')
        record.mark_ready(head_sha='abc')

        self.assertEqual(self.told(), ['snapshot', 'snapshot'])

    def test_should_tell_the_project_when_a_rebuild_is_cancelled(self) -> None:
        ProjectCodebaseSnapshot.objects.create(project=self.project, status=SnapshotStatus.PENDING, task_id='t')

        with patch('celery.result.AsyncResult'):
            CodebaseAccessService().cancel_rebuild(project=self.project)

        self.assertEqual(self.told(), ['snapshot'])
