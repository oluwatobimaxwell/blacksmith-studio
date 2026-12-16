"""Making the table and the runtime agree.

The property that matters is that every pass is safe while work is in
flight. A sweep unable to tell a stray from a busy container would be
indistinguishable from killing the run next door.
"""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.sandboxes.enums import OperationKind, SandboxState
from apps.sandboxes.models import Sandbox, SandboxOperation
from apps.sandboxes.services import SandboxReconciler
from apps.sandboxes.services.reconciler import (
    ARCHIVE_TTL_SECONDS,
    IDLE_TTL_SECONDS,
    STALE_ARCHIVING_SECONDS,
    STALE_LEASE_SECONDS,
    STRANDED_TTL_SECONDS,
)
from apps.sandboxes.__tests__._factories import FakeEngine, FakeHandle, seed_task


class _Reconcile(TestCase):
    def setUp(self) -> None:
        self.task = seed_task()
        self.project = self.task.sprint.project

    def sandbox(
        self,
        *,
        state=SandboxState.READY,
        idle_seconds: int = 0,
        ready: bool = True,
    ) -> Sandbox:
        record = Sandbox.objects.create(
            project=self.project, task=self.task, state=state,
            container_id='c1', endpoint='http://bsx:8766',
            ready_at=timezone.now() if ready else None,
        )
        if idle_seconds:
            Sandbox.objects.filter(pk=record.pk).update(
                last_used_at=timezone.now() - timedelta(
                    seconds=idle_seconds,
                ),
            )
            record.refresh_from_db()
        return record

    def lease(self, record: Sandbox, *, open_lease: bool = True):
        return SandboxOperation.objects.create(
            sandbox=record,
            kind=OperationKind.IMPLEMENT,
            ended_at=None if open_lease else timezone.now(),
        )


class IdleTests(_Reconcile):
    def test_should_suspend_a_container_nobody_came_back_for(
        self,
    ) -> None:
        """The review may never arrive, or arrive tomorrow: the container
        goes and the work stays."""
        record = self.sandbox(idle_seconds=IDLE_TTL_SECONDS + 60)
        self.lease(record, open_lease=False)
        engine = FakeEngine([FakeHandle('c1', str(record.pk))])

        suspended = SandboxReconciler(engine=engine).suspend_idle()

        record.refresh_from_db()
        self.assertEqual(suspended, 1)
        self.assertEqual((record.state, record.container_id, record.endpoint), (SandboxState.SUSPENDED, '', ''))
        self.assertEqual((engine.removed, engine.removed_disks), (['c1'], []))

    def test_should_suspend_a_container_that_never_had_a_lease(self) -> None:
        """A worker that died between starting it and leasing it. Nothing
        is using it, so it is idle like any other."""
        record = self.sandbox(idle_seconds=IDLE_TTL_SECONDS + 60)
        engine = FakeEngine([FakeHandle('c1', str(record.pk))])

        suspended = SandboxReconciler(engine=engine).suspend_idle()

        record.refresh_from_db()
        self.assertEqual(suspended, 1)
        self.assertEqual(record.state, SandboxState.SUSPENDED)

    def test_should_discard_an_idle_container_kept_for_nobody(self) -> None:
        """A project's own, such as a scan's: nothing would ever resume it."""
        record = self.sandbox(idle_seconds=IDLE_TTL_SECONDS + 60)
        Sandbox.objects.filter(pk=record.pk).update(task=None)
        engine = FakeEngine([FakeHandle('c1', str(record.pk))])

        SandboxReconciler(engine=engine).suspend_idle()

        record.refresh_from_db()
        self.assertEqual(record.state, SandboxState.FINISHED)
        self.assertEqual(engine.removed_disks, [str(record.pk)])

    def test_should_leave_a_container_still_within_its_ttl(self) -> None:
        """An implementation hands over to a review seconds later."""
        record = self.sandbox(idle_seconds=10)
        self.lease(record, open_lease=False)

        SandboxReconciler(engine=FakeEngine()).suspend_idle()

        record.refresh_from_db()
        self.assertEqual(record.state, SandboxState.READY)

    def test_should_never_suspend_a_busy_container(self) -> None:
        """An open lease means something is using it right now, however
        long ago the lease was opened. A long agent run is exactly the
        case that would look idle."""
        record = self.sandbox(idle_seconds=IDLE_TTL_SECONDS * 10)
        self.lease(record, open_lease=True)

        suspended = SandboxReconciler(engine=FakeEngine()).suspend_idle()

        record.refresh_from_db()
        self.assertEqual(suspended, 0)
        self.assertEqual(record.state, SandboxState.READY)


@override_settings(SANDBOX_SUSPENDED_HOURS=24, SANDBOX_SUSPENDED_GB=1)
class PutAwayTests(_Reconcile):
    DAY = 24 * 3600

    def test_should_measure_no_volume_when_nothing_is_suspended(self) -> None:
        """Measuring reads every file of every volume, every pass."""
        engine = FakeEngine(disks={'1': 10})

        SandboxReconciler(engine=engine).run()

        self.assertEqual(getattr(engine, 'sized_reads', 0), 0)

    def test_should_leave_a_leased_box_where_it_is(self) -> None:
        """A base is suspended while its build, still leased, uploads it."""
        record = self.sandbox(state=SandboxState.SUSPENDED, idle_seconds=self.DAY + 60)
        self.lease(record, open_lease=True)

        self.assertEqual(SandboxReconciler(engine=FakeEngine()).put_away_suspended(), 0)

    def test_should_discard_a_suspended_box_past_its_hours_with_no_bucket(self) -> None:
        record = self.sandbox(state=SandboxState.SUSPENDED, idle_seconds=self.DAY + 60)
        engine = FakeEngine()

        with patch('apps.sandboxes.services.archive_bucket.ArchiveBucket.configured', return_value=False):
            put_away = SandboxReconciler(engine=engine).put_away_suspended()

        record.refresh_from_db()
        self.assertEqual((put_away, record.state), (1, SandboxState.FINISHED))
        self.assertEqual(engine.removed_disks, [str(record.pk)])

    def test_should_queue_a_suspended_box_past_its_hours_for_the_bucket(self) -> None:
        record = self.sandbox(state=SandboxState.SUSPENDED, idle_seconds=self.DAY + 60)

        with patch('apps.sandboxes.services.archive_bucket.ArchiveBucket.configured', return_value=True), \
                patch('apps.sandboxes.tasks.archive_sandbox.delay') as queued:
            SandboxReconciler(engine=FakeEngine()).put_away_suspended()

        record.refresh_from_db()
        self.assertEqual(record.state, SandboxState.ARCHIVING)
        queued.assert_called_once_with(str(record.pk))

    def test_should_keep_a_suspended_box_within_its_hours_and_the_cap(self) -> None:
        record = self.sandbox(state=SandboxState.SUSPENDED, idle_seconds=IDLE_TTL_SECONDS + 60)

        put_away = SandboxReconciler(engine=FakeEngine(disks={str(record.pk): 10})).put_away_suspended()

        record.refresh_from_db()
        self.assertEqual((put_away, record.state), (0, SandboxState.SUSPENDED))

    def test_should_put_away_the_oldest_until_under_the_cap(self) -> None:
        gb = 1024 ** 3
        older = self.sandbox(state=SandboxState.SUSPENDED, idle_seconds=7200)
        newer = self.sandbox(state=SandboxState.SUSPENDED, idle_seconds=3600)
        running = self.sandbox()
        engine = FakeEngine(disks={str(older.pk): gb, str(newer.pk): gb // 2, str(running.pk): 5 * gb})

        with patch('apps.sandboxes.services.archive_bucket.ArchiveBucket.configured', return_value=False):
            put_away = SandboxReconciler(engine=engine).put_away_suspended()

        older.refresh_from_db()
        newer.refresh_from_db()
        self.assertEqual(put_away, 1)
        self.assertEqual((older.state, newer.state), (SandboxState.FINISHED, SandboxState.SUSPENDED))


class ArchiveLifetimeTests(_Reconcile):
    def test_should_take_back_an_archiving_row_whose_worker_went_away(self) -> None:
        record = self.sandbox(state=SandboxState.ARCHIVING)
        Sandbox.objects.filter(pk=record.pk).update(updated_at=timezone.now() - timedelta(seconds=STALE_ARCHIVING_SECONDS + 60))

        recovered = SandboxReconciler(engine=FakeEngine()).recover_archiving()

        record.refresh_from_db()
        self.assertEqual((recovered, record.state), (1, SandboxState.SUSPENDED))

    def test_should_delete_an_archive_nobody_came_back_for(self) -> None:
        record = self.sandbox(state=SandboxState.ARCHIVED, idle_seconds=ARCHIVE_TTL_SECONDS + 60)
        Sandbox.objects.filter(pk=record.pk).update(archive_secret='sealed')
        record.refresh_from_db()

        with patch('apps.sandboxes.services.sandbox_archives.SandboxArchives.forget') as forget:
            expired = SandboxReconciler(engine=FakeEngine()).expire_archives()

        record.refresh_from_db()
        self.assertEqual((expired, record.state), (1, SandboxState.FINISHED))
        forget.assert_called_once()


class OrphanDiskTests(_Reconcile):
    def test_should_delete_a_volume_no_row_keeps(self) -> None:
        finished = self.sandbox(state=SandboxState.FINISHED)
        engine = FakeEngine(disks={str(finished.pk): 1, 'no-such-row': 1})

        removed = SandboxReconciler(engine=engine).remove_orphan_disks(engine.disks())

        self.assertEqual(removed, 2)
        self.assertEqual(sorted(engine.removed_disks), sorted([str(finished.pk), 'no-such-row']))

    def test_should_keep_the_volume_of_a_live_suspended_or_archiving_box(self) -> None:
        kept = [self.sandbox(), self.sandbox(state=SandboxState.SUSPENDED), self.sandbox(state=SandboxState.ARCHIVING)]
        engine = FakeEngine(disks={str(record.pk): 1 for record in kept})

        removed = SandboxReconciler(engine=engine).remove_orphan_disks(engine.disks())

        self.assertEqual((removed, engine.removed_disks), (0, []))


class FreeRoomTests(_Reconcile):
    """A full node makes way by suspending a sandbox nothing is working in."""

    def test_should_take_the_one_used_longest_ago(self) -> None:
        older, newer = self.sandbox(idle_seconds=600), self.sandbox(idle_seconds=60)
        engine = FakeEngine([FakeHandle('c1', str(older.pk)), FakeHandle('c1', str(newer.pk))])

        freed = SandboxReconciler(engine=engine).free_room()

        older.refresh_from_db()
        newer.refresh_from_db()
        self.assertTrue(freed)
        self.assertEqual((older.state, newer.state), (SandboxState.SUSPENDED, SandboxState.READY))

    def test_should_never_take_one_in_use(self) -> None:
        record = self.sandbox(idle_seconds=600)
        self.lease(record, open_lease=True)

        freed = SandboxReconciler(engine=FakeEngine()).free_room()

        record.refresh_from_db()
        self.assertFalse(freed)
        self.assertEqual(record.state, SandboxState.READY)

    def test_should_take_away_a_box_kept_for_nobody_to_make_room(self) -> None:
        record = self.sandbox(idle_seconds=60)
        Sandbox.objects.filter(pk=record.pk).update(task=None)
        engine = FakeEngine([FakeHandle('c1', str(record.pk))])

        self.assertTrue(SandboxReconciler(engine=engine).free_room())

        record.refresh_from_db()
        self.assertEqual(record.state, SandboxState.FINISHED)



class LostTests(_Reconcile):
    def test_should_mark_a_row_whose_container_went_away(self) -> None:
        """A node reboots and takes containers with it, leaving rows
        that still say ready."""
        record = self.sandbox()

        lost = SandboxReconciler(engine=FakeEngine([])).mark_lost()

        record.refresh_from_db()
        self.assertEqual(lost, 1)
        self.assertEqual(record.state, SandboxState.LOST)

    def test_should_tell_the_project_who_is_working_now(self) -> None:
        """A run reads its sandbox's state, so the tabs showing it are told."""
        self.sandbox()

        with patch('apps.sprints.services.live.ActiveRuns.publish') as publish:
            SandboxReconciler(engine=FakeEngine([])).mark_lost()

        publish.assert_called_once_with(self.project.id)

    def test_should_not_mark_lost_a_row_whose_container_stands(
        self,
    ) -> None:
        record = self.sandbox()
        engine = FakeEngine([FakeHandle('c1', str(record.pk))])

        SandboxReconciler(engine=engine).mark_lost()

        record.refresh_from_db()
        self.assertEqual(record.state, SandboxState.READY)

    def test_should_leave_a_row_that_has_not_started_yet(self) -> None:
        """A row is written before its container exists, so a pending
        row with no container is the ordinary case for a second or
        two, not a fault."""
        record = self.sandbox(state=SandboxState.PENDING, ready=False)

        SandboxReconciler(engine=FakeEngine([])).mark_lost()

        record.refresh_from_db()
        self.assertEqual(record.state, SandboxState.PENDING)

    def test_should_distinguish_lost_from_finished(self) -> None:
        """Nobody decided a lost container, and that difference is the
        only signal that something is wrong with a host."""
        record = self.sandbox()

        SandboxReconciler(engine=FakeEngine([])).mark_lost()

        record.refresh_from_db()
        self.assertNotEqual(record.state, SandboxState.FINISHED)
        self.assertIn('went away', record.message)


class OrphanTests(_Reconcile):
    def test_should_remove_a_container_with_no_row(self) -> None:
        """A worker killed between starting a container and writing
        the row leaves something no query would ever find."""
        engine = FakeEngine([FakeHandle('stray', 'no-such-row')])

        removed = SandboxReconciler(engine=engine).remove_orphans()

        self.assertEqual(removed, 1)
        self.assertEqual(engine.removed, ['stray'])

    def test_should_remove_a_container_whose_row_is_finished(
        self,
    ) -> None:
        record = self.sandbox(state=SandboxState.FINISHED)
        engine = FakeEngine([FakeHandle('c1', str(record.pk))])

        SandboxReconciler(engine=engine).remove_orphans()

        self.assertEqual(engine.removed, ['c1'])

    def test_should_never_remove_a_container_a_live_row_claims(
        self,
    ) -> None:
        """The one that would kill the run next door."""
        record = self.sandbox()
        engine = FakeEngine([FakeHandle('c1', str(record.pk))])

        removed = SandboxReconciler(engine=engine).remove_orphans()

        self.assertEqual(removed, 0)
        self.assertEqual(engine.removed, [])


class RunTests(_Reconcile):
    def test_should_report_what_each_pass_did(self) -> None:
        engine = FakeEngine([FakeHandle('stray', 'no-such-row')])

        result = SandboxReconciler(engine=engine).run()

        self.assertEqual(
            set(result),
            {'abandoned', 'idle', 'stale_archiving', 'expired', 'bases_expired', 'stranded', 'unbilled',
             'put_away', 'lost', 'orphans', 'orphan_disks'},
        )
        self.assertEqual(result['orphans'], 1)

    def test_should_be_safe_to_run_against_nothing(self) -> None:
        self.assertEqual(
            SandboxReconciler(engine=FakeEngine()).run(),
            {'abandoned': 0, 'idle': 0, 'stale_archiving': 0, 'expired': 0, 'bases_expired': 0, 'stranded': 0, 'unbilled': 0,
             'put_away': 0, 'lost': 0, 'orphans': 0, 'orphan_disks': 0},
        )


class EngineWiringTests(_Reconcile):
    def test_should_suspend_through_the_engine_it_was_given(self) -> None:
        """Otherwise the idle pass quietly builds a second engine and
        the injected one is never used — which makes a passing test
        prove nothing."""
        record = self.sandbox(idle_seconds=IDLE_TTL_SECONDS + 60)
        self.lease(record, open_lease=False)
        engine = FakeEngine([FakeHandle('c1', str(record.pk))])

        SandboxReconciler(engine=engine).suspend_idle()

        self.assertEqual(engine.removed, ['c1'])


class StrandedTests(_Reconcile):
    """Rows that never got a container at all.

    `mark_lost` skips rows with no `ready_at`, because one written a
    second ago has not started yet. That left this case uncovered.
    """

    def stranded(self, *, age_seconds: int):
        record = self.sandbox(state=SandboxState.PENDING, ready=False)
        Sandbox.objects.filter(pk=record.pk).update(
            updated_at=timezone.now() - timedelta(seconds=age_seconds),
        )
        record.refresh_from_db()
        return record

    def test_should_fail_a_row_whose_start_never_happened(self) -> None:
        record = self.stranded(age_seconds=STRANDED_TTL_SECONDS + 60)

        failed = SandboxReconciler(engine=FakeEngine()).fail_stranded()

        record.refresh_from_db()
        self.assertEqual(failed, 1)
        self.assertEqual(record.state, SandboxState.FAILED)
        self.assertIn('never started', record.message)

    def test_should_tell_the_project_a_start_never_happened(self) -> None:
        self.stranded(age_seconds=STRANDED_TTL_SECONDS + 60)

        with patch('apps.sprints.services.live.ActiveRuns.publish') as publish:
            SandboxReconciler(engine=FakeEngine()).fail_stranded()

        publish.assert_called_once_with(self.project.id)

    def test_should_leave_a_row_that_is_still_starting(self) -> None:
        """An image pull and a health poll take real time, and a row
        mid-start is the ordinary case rather than a fault."""
        record = self.stranded(age_seconds=30)

        SandboxReconciler(engine=FakeEngine()).fail_stranded()

        record.refresh_from_db()
        self.assertEqual(record.state, SandboxState.PENDING)

    def test_should_leave_a_row_that_did_start(self) -> None:
        """`ready_at` set means a container existed, which makes it
        `mark_lost`'s business rather than this pass's."""
        record = self.sandbox(state=SandboxState.READY)
        Sandbox.objects.filter(pk=record.pk).update(
            created_at=timezone.now() - timedelta(days=1),
        )

        self.assertEqual(
            SandboxReconciler(engine=FakeEngine()).fail_stranded(), 0,
        )


class ScheduledTests(TestCase):
    """The beat task. The reconciler was correct and unscheduled,
    which is the same as absent — it let a container stand for the
    best part of an hour."""

    def test_should_do_nothing_when_sandboxes_are_off(self) -> None:
        """Production has no Docker socket, and a failed reach for one
        every five minutes is noise that teaches people to ignore the
        log."""
        from apps.sandboxes.tasks import reconcile_sandboxes

        with override_settings(AGENT_SANDBOXES_ENABLED=False):
            with patch(
                'apps.sandboxes.services.SandboxReconciler.run',
            ) as run:
                result = reconcile_sandboxes()

        run.assert_not_called()
        self.assertEqual(result['reason'], 'disabled')

    def test_should_report_what_it_swept(self) -> None:
        from apps.sandboxes.tasks import reconcile_sandboxes

        with override_settings(AGENT_SANDBOXES_ENABLED=True):
            with patch(
                'apps.sandboxes.services.SandboxReconciler.run',
                return_value={'idle': 1, 'stranded': 0,
                              'lost': 0, 'orphans': 2},
            ):
                result = reconcile_sandboxes()

        self.assertTrue(result['ok'])
        self.assertEqual(result['orphans'], 2)

    def test_should_not_let_a_failed_sweep_crash_beat(self) -> None:
        """A scheduled task that raises stops being scheduled."""
        from apps.sandboxes.tasks import reconcile_sandboxes

        with override_settings(AGENT_SANDBOXES_ENABLED=True):
            with patch(
                'apps.sandboxes.services.SandboxReconciler.run',
                side_effect=RuntimeError('no daemon'),
            ):
                result = reconcile_sandboxes()

        self.assertFalse(result['ok'])


class BlindSweepTests(_Reconcile):
    """What the reconciler does when it cannot see the runtime.

    Run from a process with no way to reach the daemon, `find` used to
    answer `[]` and the sweep concluded every container was gone —
    marking a live sandbox lost, which would have had the next pass
    remove a container doing work.
    """

    def _blind(self):
        engine = FakeEngine()
        engine.find = lambda *a, **k: (_ for _ in ()).throw(
            RuntimeError('no socket'),
        )
        return engine

    def test_should_skip_the_passes_that_need_a_full_list(self) -> None:
        record = self.sandbox()

        result = SandboxReconciler(engine=self._blind()).run()

        record.refresh_from_db()
        self.assertEqual(record.state, SandboxState.READY)
        self.assertEqual(result['lost'], 0)
        self.assertEqual(result['orphans'], 0)

    def test_should_say_that_it_could_not_see(self) -> None:
        """Silence and 'nothing to do' are the same shape otherwise,
        and only one of them is worth investigating."""
        result = SandboxReconciler(engine=self._blind()).run()

        self.assertEqual(result.get('blind'), 1)

    def test_should_still_do_what_it_can_from_the_table(self) -> None:
        """Idle and stranded are decided from rows and timestamps, so
        they hold even when the runtime is unreachable."""
        record = self.sandbox(idle_seconds=IDLE_TTL_SECONDS + 60)
        self.lease(record, open_lease=False)

        result = SandboxReconciler(engine=self._blind()).run()

        self.assertEqual(result['idle'], 1)


class AbandonedLeaseTests(_Reconcile):
    """The hole every other pass depends on being closed.

    A `finally` does not run when a process is killed, and that
    happens for ordinary reasons — a deploy, an OOM, a restart mid
    review. What it leaves is an open lease, and an open lease is what
    busy means: the container is excused from the idle pass, is not an
    orphan because its row is live, and is not lost because it is
    still running. Nothing would ever collect it.
    """

    def aged_lease(self, *, seconds: int):
        record = self.sandbox()
        op = self.lease(record, open_lease=True)
        SandboxOperation.objects.filter(pk=op.pk).update(
            created_at=timezone.now() - timedelta(seconds=seconds),
        )
        return record, op

    def test_should_close_a_lease_no_worker_is_holding(self) -> None:
        record, op = self.aged_lease(seconds=STALE_LEASE_SECONDS + 60)
        engine = FakeEngine([FakeHandle('c1', str(record.pk))])

        closed = SandboxReconciler(engine=engine).close_abandoned()

        op.refresh_from_db()
        record.refresh_from_db()
        self.assertEqual(closed, 1)
        self.assertFalse(op.is_open)
        self.assertEqual(record.state, SandboxState.FINISHED)
        self.assertIn('went away', record.message)

    def test_should_leave_a_lease_that_is_plausibly_still_running(
        self,
    ) -> None:
        """A review takes minutes and an implementation longer. The
        ceiling is past what any worker would allow, not past what a
        run takes."""
        record, op = self.aged_lease(seconds=600)

        SandboxReconciler(engine=FakeEngine()).close_abandoned()

        op.refresh_from_db()
        record.refresh_from_db()
        self.assertTrue(op.is_open)
        self.assertEqual(record.state, SandboxState.READY)

    def test_should_unblock_the_container_for_collection(self) -> None:
        """The point of the pass: once the lease is closed the
        container stops being excused from everything else."""
        record, _ = self.aged_lease(seconds=STALE_LEASE_SECONDS + 60)
        engine = FakeEngine([FakeHandle('c1', str(record.pk))])

        SandboxReconciler(engine=engine).run()

        self.assertIn('c1', engine.removed)

    def test_should_report_it_separately(self) -> None:
        """An abandoned lease means a worker died, which is worth
        seeing distinctly from an idle container nobody wanted."""
        self.aged_lease(seconds=STALE_LEASE_SECONDS + 60)

        result = SandboxReconciler(engine=FakeEngine()).run()

        self.assertEqual(result['abandoned'], 1)
