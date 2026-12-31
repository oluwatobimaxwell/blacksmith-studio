"""Acquiring, reusing and releasing a sandbox.

The rule under test is "one sandbox, one session": an implementation
and the review that follows share a container, and a re-review days
later does not.
"""

from __future__ import annotations

from unittest.mock import patch

from django.conf import settings
from django.test import TestCase

from services.developer.container import ContainerError

from apps.sandboxes.enums import OperationKind, SandboxState
from apps.sandboxes.models import Sandbox, SandboxOperation
from apps.sandboxes.services import SandboxService
from apps.sandboxes.services.model_gate import SandboxModelAccess
from apps.sandboxes.__tests__._factories import FakeBox, seed_task


class _Acquire(TestCase):
    def setUp(self) -> None:
        self.task = seed_task()
        self.project = self.task.sprint.project
        self.box = FakeBox()
        # The workspace is made on disk, which a unit test has no
        # business doing. Where it *would* go is asserted separately.
        mkdir = patch('pathlib.Path.mkdir')
        mkdir.start()
        self.addCleanup(mkdir.stop)
        # A kept container is reached by attaching to it; here, the fake.
        attach = patch.object(SandboxService, 'attach', return_value=self.box)
        attach.start()
        self.addCleanup(attach.stop)
        # Whether a kept container runs an older image is the launcher's to say; here, it never does.
        outdated = patch('services.developer.container.AgentSandbox.is_outdated', return_value=False)
        self.outdated = outdated.start()
        self.addCleanup(outdated.stop)

    def acquire(self, *, kind=OperationKind.IMPLEMENT, **over):
        with patch(
            'services.developer.container.AgentSandbox.over',
            return_value=self.box,
        ) as started:
            operation, box = SandboxService().acquire(
                subject=self.task, kind=kind, **over,
            )
        self.started = started
        return operation, box


class AcquireTests(_Acquire):
    def test_should_write_the_row_before_starting_the_container(
        self,
    ) -> None:
        """The container is named after the row, so the row has to
        exist first."""
        operation, _ = self.acquire()

        record = operation.sandbox
        self.assertEqual(
            self.started.call_args.kwargs['ref'].id, str(record.pk),
        )

    def test_should_record_what_the_runtime_gave_back(self) -> None:
        """The endpoint and the container id are how a later task
        reaches a container it did not create."""
        operation, _ = self.acquire()

        record = operation.sandbox
        self.assertEqual(record.state, SandboxState.READY)
        self.assertEqual(record.container_id, 'c1')
        self.assertTrue(record.endpoint)

    def test_should_record_where_the_tree_starts(self) -> None:
        """Read once, at the clone. Everything this sandbox ever does
        is measured from here, which is what lets one container serve
        a whole ticket."""
        operation, _ = self.acquire()

        self.assertEqual(operation.sandbox.base_sha, 'basesha')

    def test_should_record_the_operating_system_it_runs(self) -> None:
        operation, _ = self.acquire()

        record = operation.sandbox
        self.assertEqual(
            (record.os_name, record.kernel, record.arch),
            ('Debian GNU/Linux 12 (bookworm)', '6.10.14-linuxkit', 'aarch64'),
        )

    def test_should_open_a_lease_for_the_operation(self) -> None:
        operation, _ = self.acquire(kind=OperationKind.REVIEW)

        self.assertEqual(operation.kind, OperationKind.REVIEW)
        self.assertTrue(operation.is_open)

    def test_should_mark_the_row_failed_when_it_cannot_start(
        self,
    ) -> None:
        """Otherwise the reconciler goes looking for a container that
        never existed."""
        with patch(
            'services.developer.container.AgentSandbox.over',
            side_effect=ContainerError('no daemon'),
        ):
            with self.assertRaises(ContainerError):
                SandboxService().acquire(
                    subject=self.task, kind=OperationKind.IMPLEMENT,
                )

        record = Sandbox.objects.get()
        self.assertEqual(record.state, SandboxState.FAILED)
        self.assertIn('no daemon', record.message)


class ReuseTests(_Acquire):
    def test_should_reuse_the_container_for_the_review_that_follows(
        self,
    ) -> None:
        """The whole point of the session. Two operations, one
        container, one clone."""
        first, _ = self.acquire(kind=OperationKind.IMPLEMENT)
        SandboxService().release(first, box=self.box)

        second, _ = self.acquire(kind=OperationKind.REVIEW)

        self.assertEqual(second.sandbox_id, first.sandbox_id)
        self.assertEqual(Sandbox.objects.count(), 1)

    def test_should_bring_a_kept_containers_branches_up_to_date(self) -> None:
        """Its branches may have moved since it cloned, and a review
        standing at a stale head reviews the wrong code."""
        first, _ = self.acquire(kind=OperationKind.IMPLEMENT)
        SandboxService().release(first, box=self.box)

        self.acquire(kind=OperationKind.REVIEW)

        self.assertEqual(self.box.fetched, 1)
        self.assertTrue(self.box.remote.startswith(settings.GIT_GATE_URL))

    def test_should_reuse_a_ready_container_whose_first_lease_never_came(self) -> None:
        """A worker that died between starting the container and taking its
        lease leaves a ready row with no operations. That is idle, not busy,
        and the next operation on the ticket should use it."""
        stranded = Sandbox.objects.create(
            project=self.project, task=self.task, state=SandboxState.READY,
            container_id='c1', endpoint='http://bsx:8766',
        )

        operation, _ = self.acquire(kind=OperationKind.REVIEW)

        self.assertEqual(operation.sandbox_id, stranded.pk)
        self.assertEqual(Sandbox.objects.count(), 1)

    def test_should_not_reuse_a_container_that_is_busy(self) -> None:
        """An open lease is what busy means, so a second operation
        gets its own rather than talking over the first."""
        first, _ = self.acquire(kind=OperationKind.IMPLEMENT)

        second, _ = self.acquire(kind=OperationKind.REVIEW)

        self.assertNotEqual(second.sandbox_id, first.sandbox_id)

    def test_should_restart_a_kept_container_on_the_current_image_with_its_work(self) -> None:
        """A box kept from before a deploy would run the old agent for as long as it lives: suspended on its kept
        work instead, then resumed on the current image."""
        first, _ = self.acquire(kind=OperationKind.IMPLEMENT)
        SandboxService().release(first, box=self.box)
        self.outdated.return_value = True

        second, _ = self.acquire(kind=OperationKind.REVIEW)

        record = Sandbox.objects.get(pk=first.sandbox_id)
        self.assertEqual(second.sandbox_id, record.pk)
        self.assertEqual(Sandbox.objects.count(), 1)
        self.assertTrue(self.box.suspended)
        self.assertEqual(record.state, SandboxState.READY)
        self.assertTrue(self.started.called)

    def test_should_resume_a_suspended_sandbox_on_its_kept_work(self) -> None:
        """Its container went while nobody used it; the next operation
        starts one on the same row and the same volume."""
        suspended = Sandbox.objects.create(
            project=self.project, task=self.task, state=SandboxState.SUSPENDED, base_sha='firstsha',
        )

        operation, _ = self.acquire(kind=OperationKind.REVIEW)

        suspended.refresh_from_db()
        self.assertEqual(operation.sandbox_id, suspended.pk)
        self.assertEqual(Sandbox.objects.count(), 1)
        self.assertEqual(suspended.state, SandboxState.READY)
        self.assertEqual(suspended.container_id, self.box.handle.id)
        self.assertIsNotNone(suspended.ready_at)

    def test_should_keep_a_resumed_sandboxs_clone_point(self) -> None:
        """Measured from anywhere else, its earlier commits would fall
        out of the change."""
        suspended = Sandbox.objects.create(
            project=self.project, task=self.task, state=SandboxState.SUSPENDED, base_sha='firstsha',
        )

        self.acquire(kind=OperationKind.REVIEW)

        suspended.refresh_from_db()
        self.assertEqual(suspended.base_sha, 'firstsha')

    def test_should_bring_an_archived_sandbox_back_before_resuming_it(self) -> None:
        """Its work comes back from the bucket into a volume, then the archive
        goes: one copy at a time."""
        archived = Sandbox.objects.create(
            project=self.project, task=self.task, state=SandboxState.ARCHIVED, archive_secret='sealed',
        )
        with patch('apps.sandboxes.services.sandbox_archives.SandboxArchives.restore') as restore, \
                patch('apps.sandboxes.services.sandbox_archives.SandboxArchives.forget') as forget:
            operation, _ = self.acquire(kind=OperationKind.REVIEW)

        archived.refresh_from_db()
        self.assertEqual(operation.sandbox_id, archived.pk)
        self.assertEqual(archived.state, SandboxState.READY)
        restore.assert_called_once()
        forget.assert_called_once()

    def test_should_start_afresh_when_a_suspended_sandbox_will_not_resume(self) -> None:
        suspended = Sandbox.objects.create(project=self.project, task=self.task, state=SandboxState.SUSPENDED)
        with patch.object(SandboxService, '_started', side_effect=[ContainerError('broken volume'), self.box]):
            operation, _ = SandboxService().acquire(subject=self.task, kind=OperationKind.REVIEW)

        suspended.refresh_from_db()
        self.assertEqual(suspended.state, SandboxState.FAILED)
        self.assertNotEqual(operation.sandbox_id, suspended.pk)
        self.assertEqual(operation.sandbox.state, SandboxState.READY)

    def test_should_provide_a_new_containers_toolchains(self) -> None:
        self.acquire(kind=OperationKind.IMPLEMENT)

        self.assertEqual(self.box.toolchains_provided, 1)

    def test_should_start_the_run_when_its_toolchains_could_not_be_installed(self) -> None:
        """The box installs what it lacks for itself, only slower."""
        def refuse(on_progress=None):
            raise ContainerError('could not install java@21')

        self.box.provide_toolchains = refuse

        operation, _ = self.acquire(kind=OperationKind.IMPLEMENT)

        self.assertEqual(operation.sandbox.state, SandboxState.READY)

    def test_should_not_reuse_a_finished_container(self) -> None:
        first, _ = self.acquire(kind=OperationKind.PUBLISH)
        SandboxService().release(first, box=self.box)

        second, _ = self.acquire(kind=OperationKind.REVIEW)

        self.assertNotEqual(second.sandbox_id, first.sandbox_id)


class ReleaseTests(_Acquire):
    def test_should_keep_the_container_after_an_implementation(
        self,
    ) -> None:
        """The review that follows runs seconds later over the same
        code, so ending it here would buy a second clone."""
        operation, _ = self.acquire(kind=OperationKind.IMPLEMENT)

        SandboxService().release(operation, box=self.box)

        operation.sandbox.refresh_from_db()
        self.assertEqual(operation.sandbox.state, SandboxState.READY)
        self.assertEqual(self.box.discarded, 0)

    def test_should_keep_the_container_after_a_review(self) -> None:
        """Publishing that review is its own call, and the thread
        replies written there need somewhere to read the code."""
        operation, _ = self.acquire(kind=OperationKind.REVIEW)

        SandboxService().release(operation, box=self.box)

        operation.sandbox.refresh_from_db()
        self.assertEqual(operation.sandbox.state, SandboxState.READY)
        self.assertEqual(self.box.discarded, 0)

    def test_should_discard_the_container_after_publishing(self) -> None:
        """Publishing is the last phase of a review session."""
        operation, _ = self.acquire(kind=OperationKind.PUBLISH)

        SandboxService().release(operation, box=self.box)

        operation.sandbox.refresh_from_db()
        self.assertEqual(operation.sandbox.state, SandboxState.FINISHED)
        self.assertEqual(self.box.discarded, 1)

    def test_should_tell_the_project_when_the_container_goes(self) -> None:
        """A run reads its sandbox's state, so the tabs showing who is working are told."""
        operation, _ = self.acquire(kind=OperationKind.PUBLISH)

        with patch('apps.sprints.services.live.ActiveRuns.publish') as publish:
            SandboxService().release(operation, box=self.box)

        publish.assert_called_once_with(operation.sandbox.project_id)

    def test_should_close_the_lease_either_way(self) -> None:
        """An open lease makes a sandbox busy forever: the reconciler
        will not collect it and the next operation will not reuse
        it."""
        operation, _ = self.acquire(kind=OperationKind.IMPLEMENT)

        SandboxService().release(operation, box=self.box)

        operation.refresh_from_db()
        self.assertFalse(operation.is_open)

    def test_should_not_raise_when_discarding_fails(self) -> None:
        """A release that throws leaves the lease open, which is worse
        than a container left for the reconciler."""
        operation, _ = self.acquire(kind=OperationKind.PUBLISH)
        self.box.discard = lambda: (_ for _ in ()).throw(OSError('gone'))

        SandboxService().release(operation, box=self.box)

        operation.refresh_from_db()
        self.assertFalse(operation.is_open)


class ModelAccessTests(_Acquire):
    def test_should_start_a_sandbox_that_reaches_the_model_through_the_gate(self) -> None:
        """It holds no model credential, so without this its agent cannot answer."""
        self.acquire()

        self.assertIsInstance(self.started.call_args.kwargs['model_access'], SandboxModelAccess)

    def test_should_start_a_sandbox_whose_agent_answers_only_to_its_own_token(self) -> None:
        from apps.sandboxes.services.sidecar_token import SidecarToken

        operation, _ = self.acquire()

        self.assertEqual(self.started.call_args.kwargs['sidecar_token'], SidecarToken.for_sandbox(operation.sandbox))

    def test_should_give_each_sandbox_a_token_of_its_own(self) -> None:
        from apps.sandboxes.services.sidecar_token import SidecarToken

        first = Sandbox.objects.create(project=self.project, task=self.task, state=SandboxState.READY)
        second = Sandbox.objects.create(project=self.project, task=self.task, state=SandboxState.READY)

        self.assertNotEqual(SidecarToken.for_sandbox(first), SidecarToken.for_sandbox(second))
        self.assertEqual(SidecarToken.for_sandbox(first), SidecarToken.for_sandbox(first))


class ShareTests(_Acquire):
    """A review of a chat's change, read in the chat's own container while it is up."""

    def setUp(self) -> None:
        super().setUp()
        from apps.ai.agent_slugs import AgentSlug
        from apps.sprints.models import ProjectSession
        from apps.sprints.utils.enums import ProjectSessionKind

        self.chat = ProjectSession.objects.create(
            project=self.project, user=self.project.user, kind=ProjectSessionKind.AGENT, agent_slug=AgentSlug.RAVI,
        )

    def chat_box(self, state=SandboxState.READY) -> Sandbox:
        return Sandbox.objects.create(project=self.project, session=self.chat, state=state, endpoint='http://box:7000')

    def test_should_lend_the_chats_container_while_its_agent_works_in_it(self) -> None:
        box = self.chat_box()
        SandboxOperation.objects.create(sandbox=box, kind=OperationKind.IMPLEMENT)

        operation, lent = SandboxService().share(self.chat, kind=OperationKind.REVIEW, ref_id='12')

        self.assertEqual((operation.sandbox_id, operation.kind), (box.pk, OperationKind.REVIEW))
        self.assertIs(lent, self.box)

    def test_should_lend_nothing_when_the_chats_container_is_not_up(self) -> None:
        self.chat_box(SandboxState.SUSPENDED)

        self.assertIsNone(SandboxService().share(self.chat, kind=OperationKind.REVIEW))

    def test_should_let_the_chats_next_turn_claim_its_container_while_a_review_shares_it(self) -> None:
        box = self.chat_box()
        SandboxService().share(self.chat, kind=OperationKind.REVIEW)

        with patch('apps.sandboxes.services.sandbox_service.SandboxService.through_gate'):
            operation, _ = SandboxService().acquire(subject=self.chat, kind=OperationKind.IMPLEMENT)

        self.assertEqual(operation.sandbox_id, box.pk)
        self.assertFalse(operation.shared)

    def test_should_keep_the_chats_container_after_the_review_is_published(self) -> None:
        box = self.chat_box()
        operation, _ = SandboxService().share(self.chat, kind=OperationKind.PUBLISH)

        SandboxService().release(operation, box=self.box)

        box.refresh_from_db()
        self.assertEqual((box.state, self.box.discarded), (SandboxState.READY, 0))


class SessionTests(_Acquire):
    def test_should_release_even_when_the_body_raises(self) -> None:
        with patch(
            'services.developer.container.AgentSandbox.over',
            return_value=self.box,
        ):
            with self.assertRaises(RuntimeError):
                with SandboxService().session(
                    subject=self.task, kind=OperationKind.PUBLISH,
                ):
                    raise RuntimeError('the query blew up')

        self.assertFalse(SandboxOperation.objects.get().is_open)
        self.assertEqual(self.box.discarded, 1)


class DerivedTests(_Acquire):
    """What the caller no longer has to pass, and therefore can no
    longer get wrong."""

    def test_should_take_the_project_from_the_ticket(self) -> None:
        """Passed separately, a project could disagree with the task's
        own — and a container mounted on another project's tree is not
        a mistake that announces itself."""
        operation, _ = self.acquire()

        self.assertEqual(operation.sandbox.project_id, self.project.id)

    def test_should_clone_through_the_gate_with_a_grant_that_pushes_nothing(self) -> None:
        """Nothing of the host's is mounted in: the tree comes from
        GitHub, through the gate, on a grant that is gone once the clone is."""
        from apps.sandboxes.models import GitGrant

        operation, _ = self.acquire()

        self.assertTrue(self.started.call_args.args[0].startswith(settings.GIT_GATE_URL))
        grant = GitGrant.objects.get(sandbox=operation.sandbox)
        self.assertEqual(grant.branch, '')
        self.assertIsNotNone(grant.revoked_at)

    def test_should_own_nothing_on_the_host(self) -> None:
        """The tree lives inside the container, so there is no
        directory out here to name, create or clean up."""
        operation, _ = self.acquire()

        self.assertFalse(
            hasattr(operation.sandbox, 'workspace_path'),
        )


class ProjectSubjectTests(_Acquire):
    """A sandbox for a project and no ticket.

    Codebase questions, studies, scaffolding: work about a repository
    rather than about one piece of it. `Sandbox.task` has been
    nullable since the table was written, and this is what makes that
    reachable.
    """

    def acquire_project(self, *, kind=OperationKind.REVIEW):
        with patch(
            'services.developer.container.AgentSandbox.over',
            return_value=self.box,
        ):
            return SandboxService().acquire(
                subject=self.project, kind=kind,
            )

    def test_should_start_a_sandbox_for_a_project(self) -> None:
        operation, _ = self.acquire_project()

        record = operation.sandbox
        self.assertEqual(record.project_id, self.project.id)
        self.assertIsNone(record.task_id)

    def test_should_still_clone_from_that_projects_checkout(self) -> None:
        with patch(
            'services.developer.container.AgentSandbox.over',
            return_value=self.box,
        ) as started:
            SandboxService().acquire(
                subject=self.project, kind=OperationKind.REVIEW,
            )

        self.assertTrue(started.call_args.args[0].startswith(settings.GIT_GATE_URL))

    def test_should_not_reuse_a_project_sandbox(self) -> None:
        """It belongs to no session: nothing is coming after it, and
        two unrelated questions about a codebase have no reason to
        share a container."""
        first, _ = self.acquire_project()
        SandboxService().release(first, box=self.box)

        second, _ = self.acquire_project()

        self.assertNotEqual(second.sandbox_id, first.sandbox_id)

    def test_should_refuse_a_subject_that_is_neither(self) -> None:
        """A sandbox attached to nothing is one the reconciler cannot
        reason about."""
        with self.assertRaises(TypeError):
            SandboxService().acquire(
                subject=object(), kind=OperationKind.REVIEW,
            )


class RequestTests(_Acquire):
    """Asking for a sandbox without waiting for one.

    For a caller that must answer immediately. `acquire` is the other
    half of the pair, for a caller already on a worker.
    """

    def test_should_write_a_pending_row_and_start_nothing(self) -> None:
        with patch(
            'services.developer.container.AgentSandbox.over',
        ) as started:
            record = SandboxService().request(
                subject=self.task, kind=OperationKind.IMPLEMENT,
            )

        self.assertEqual(record.state, SandboxState.PENDING)
        started.assert_not_called()

    def test_should_queue_the_start_after_the_transaction(self) -> None:
        """The worker would otherwise read a row this transaction has
        not written yet."""
        # The patch has to outlive the capture: the callbacks fire as
        # `captureOnCommitCallbacks` exits, not as `request` returns.
        with patch('apps.sandboxes.tasks.start_sandbox.delay') as queued:
            with self.captureOnCommitCallbacks(execute=True):
                record = SandboxService().request(
                    subject=self.task, kind=OperationKind.IMPLEMENT,
                )

        queued.assert_called_once_with(sandbox_id=str(record.pk))

    def test_should_leave_the_start_everything_it_needs(self) -> None:
        """The start happens in another process and is handed only an
        id, so everything it needs has to be derivable from the row."""
        with patch('apps.sandboxes.tasks.start_sandbox.delay'):
            record = SandboxService().request(
                subject=self.task, kind=OperationKind.IMPLEMENT,
            )

        self.assertEqual(record.project_id, self.project.id)


class StartTaskTests(_Acquire):
    """The job the request schedules."""

    def _record(self) -> object:
        with patch('apps.sandboxes.tasks.start_sandbox.delay'):
            with self.captureOnCommitCallbacks(execute=True):
                return SandboxService().request(
                    subject=self.task, kind=OperationKind.IMPLEMENT,
                )

    def test_should_bring_up_a_pending_row(self) -> None:
        from apps.sandboxes.tasks import start_sandbox

        record = self._record()
        with patch(
            'services.developer.container.AgentSandbox.over',
            return_value=self.box,
        ):
            result = start_sandbox(sandbox_id=str(record.pk))

        record.refresh_from_db()
        self.assertTrue(result['ok'])
        self.assertEqual(record.state, SandboxState.READY)

    def test_should_not_start_a_second_container_on_a_retry(self) -> None:
        """A retry after the first attempt succeeded, or a row somebody
        discarded while this sat in the queue."""
        from apps.sandboxes.tasks import start_sandbox

        record = self._record()
        record.state = SandboxState.FINISHED
        record.save(update_fields=['state'])

        with patch(
            'services.developer.container.AgentSandbox.over',
        ) as started:
            start_sandbox(sandbox_id=str(record.pk))

        started.assert_not_called()

    def test_should_answer_rather_than_raise_when_it_cannot_start(
        self,
    ) -> None:
        """A Celery traceback is not something the person watching a
        pending row can act on."""
        from apps.sandboxes.tasks import start_sandbox

        record = self._record()
        with patch(
            'services.developer.container.AgentSandbox.over',
            side_effect=ContainerError('no daemon'),
        ):
            result = start_sandbox(sandbox_id=str(record.pk))

        record.refresh_from_db()
        self.assertFalse(result['ok'])
        self.assertEqual(record.state, SandboxState.FAILED)

    def test_should_shrug_at_a_row_that_is_gone(self) -> None:
        from apps.sandboxes.tasks import start_sandbox

        self.assertFalse(
            start_sandbox(
                sandbox_id='00000000-0000-0000-0000-000000000000',
            )['ok'],
        )


class HostFootprintTests(_Acquire):
    """A sandbox owns nothing out here.

    It did once — a directory per session, made before the container
    started — and that had to be created by a process with the volume
    mounted writable, which the asynchronous path was not. Cloning
    inside the container removed the question rather than answering
    it.
    """

    def test_should_never_touch_the_disk(self) -> None:
        with patch('pathlib.Path.mkdir') as mkdir:
            self.acquire()

        mkdir.assert_not_called()


class SalvageTests(_Acquire):
    """A run whose worker died left its work in the container and its lease open."""

    def _dead_run_lease(self, kind=OperationKind.IMPLEMENT):
        operation, _ = self.acquire(kind=kind)
        return operation

    def test_should_save_the_work_to_the_branch_and_free_the_container(self) -> None:
        operation = self._dead_run_lease()
        self.box.commit_work = lambda message, **_: 'abc1234'
        pushed = []
        self.box.push = pushed.append
        self.box.use_remote = lambda url: None

        saved = SandboxService().salvage(self.task, branch='feat/atl-7', message='ATL-7: Save drafts', author='Tunde')

        operation.refresh_from_db()
        operation.sandbox.refresh_from_db()
        self.assertEqual((saved, pushed), ('abc1234', ['feat/atl-7']))
        self.assertFalse(operation.is_open)
        self.assertEqual(operation.sandbox.state, SandboxState.READY)

    def test_should_free_the_container_even_when_it_cannot_be_reached(self) -> None:
        operation = self._dead_run_lease()

        with patch.object(SandboxService, 'attach', side_effect=RuntimeError('gone')):
            saved = SandboxService().salvage(self.task, branch='feat/atl-7', message='m', author='a')

        operation.refresh_from_db()
        self.assertEqual(saved, '')
        self.assertFalse(operation.is_open)


class StartFailureTests(_Acquire):
    def test_should_mark_the_row_failed_on_any_error(self) -> None:
        """Not only `ContainerError`. A row left `pending` is live, so
        the reconciler will not touch its container until the stranded
        TTL is up — and a smoke test produced exactly that, from an
        `AttributeError` in the health check."""
        from apps.sandboxes.models import Sandbox

        with patch(
            'services.developer.container.AgentSandbox.over',
            side_effect=AttributeError('something unforeseen'),
        ):
            with self.assertRaises(AttributeError):
                SandboxService().acquire(
                    subject=self.task, kind=OperationKind.IMPLEMENT,
                )

        self.assertEqual(Sandbox.objects.get().state, SandboxState.FAILED)


class BusyRunTests(_Acquire):
    """A run that never got a machine goes back to queued.

    Not failed: the task is about to ask again, and a `failed` row
    would have somebody chasing a problem that does not exist.
    """

    def test_should_return_the_run_to_queued(self) -> None:
        from apps.sprints.models import TaskRun, TaskRunState
        from apps.sprints.services import TaskRunService
        from apps.sprints.services.task_work.steps import TurnStep
        from services.developer.implement import ImplementPass

        run = TaskRun.objects.create(task=self.task, agent_slug='tunde')
        outcome = ImplementPass.refused(
            ImplementPass.BUSY, 'The machines are busy.',
        )

        TurnStep(TaskRunService())._settle(run, {'outcome': outcome})

        run.refresh_from_db()
        self.assertEqual(run.state, TaskRunState.QUEUED)

    def test_should_not_read_as_a_failure(self) -> None:
        from apps.sprints.models import TaskRun, TaskRunState
        from apps.sprints.services import TaskRunService
        from apps.sprints.services.task_work.steps import TurnStep
        from services.developer.implement import ImplementPass

        run = TaskRun.objects.create(task=self.task, agent_slug='tunde')

        TurnStep(TaskRunService())._settle(
            run, {'outcome': ImplementPass.refused(ImplementPass.BUSY, 'busy')},
        )

        run.refresh_from_db()
        self.assertNotEqual(run.state, TaskRunState.FAILED)


class FullNodeTests(_Acquire):
    """A full node makes room from a sandbox nothing is working in, and is asked once more."""

    FREE_ROOM = 'apps.sandboxes.services.reconciler.SandboxReconciler.free_room'

    def _start(self, *, freed: bool):
        from services.developer.container import AtCapacity

        with patch('services.developer.container.AgentSandbox.over', side_effect=[AtCapacity('full'), self.box]) as started, \
                patch(self.FREE_ROOM, return_value=freed) as free_room:
            try:
                SandboxService().acquire(subject=self.task, kind=OperationKind.IMPLEMENT)
            finally:
                self.started, self.free_room = started, free_room

    def test_should_free_room_and_start_on_the_second_ask(self) -> None:
        self._start(freed=True)

        self.assertEqual(self.started.call_count, 2)
        self.free_room.assert_called_once()

    def test_should_wait_as_before_with_nothing_to_free(self) -> None:
        from services.developer.container import AtCapacity

        with self.assertRaises(AtCapacity):
            self._start(freed=False)

        self.assertEqual(self.started.call_count, 1)


class SandboxFreeTests(TestCase):
    """Freeing by request says a machine may be free, where putting one down for the reconciler does not."""

    def test_a_suspended_sandbox_is_announced_freed(self) -> None:
        record = Sandbox(state=SandboxState.READY)

        def suspend(target, **_):
            target.state = SandboxState.SUSPENDED

        with patch.object(SandboxService, 'put_down', side_effect=suspend), \
                patch.object(SandboxService, '_freed') as freed:
            SandboxService().free(record)
        freed.assert_called_once_with(record)

    def test_a_discarded_sandbox_is_announced_by_its_discard(self) -> None:
        record = Sandbox(state=SandboxState.READY)

        def discard(target, **_):
            target.state = SandboxState.FINISHED

        with patch.object(SandboxService, 'put_down', side_effect=discard), \
                patch.object(SandboxService, '_freed') as freed:
            SandboxService().free(record)
        freed.assert_not_called()
