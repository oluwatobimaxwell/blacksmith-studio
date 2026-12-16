"""`SandboxReconciler` — make the table and the runtime agree.

The row is a claim and the runtime is the truth, and they drift in
three ways. A node reboots and takes containers with it, leaving rows
that still say `ready`. A worker dies between starting a container and
writing the row, or is killed before it can release, leaving a
container nothing will ever ask about. And a session's second half
never arrives — the pull request failed, the gate refused, the
dispatch died — leaving a container standing with no lease on it and
nobody coming.

A fourth: a row written, and then a worker killed before its
container existed, leaving `pending` with nothing coming for it. And a
fifth, which hides all the others: a worker killed *during* an
operation, leaving a lease open — and an open lease is what busy
means, so the container it names is excused from every other pass.

More come from suspending: a box suspended and never resumed holds its
volume until it is moved to the bucket, or cleared; an archive nobody comes
back for is kept a month; a worker killed mid-archive leaves a row
`archiving`; and a volume whose row was discarded, or failed to start, is a
volume nothing will ask about.

Each of those is a different repair, so this does a pass for each rather
than one. All three are safe to run repeatedly and safe to run while
work is in flight, which is the property that matters: a sweep that
could not tell a stray from a busy container would be indistinguishable
from killing the run next door.

Meant for a beat schedule. Nothing calls it yet.
"""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import TYPE_CHECKING

from django.conf import settings
from django.utils import timezone

from apps.sandboxes.enums import LIVE_SANDBOX_STATES, ON_DISK_SANDBOX_STATES, SandboxState
from apps.sandboxes.models import Sandbox, SandboxOperation
from apps.sandboxes.services.machines import SandboxMachines
from apps.sandboxes.services.model_gate import ModelMeter
from apps.sandboxes.services.project_bases import ProjectBases
from apps.sandboxes.services.sandbox_archives import SandboxArchives
from apps.sandboxes.services.sandbox_service import SandboxService

if TYPE_CHECKING:
    from services.developer.container import ContainerEngine, ContainerHandle

logger = logging.getLogger(__name__)

__all__ = ['SandboxReconciler']

#: How long a container may stand with no lease on it before it is
#: suspended. An hour, the same as a chat session waits for its next
#: message: a developer back within it finds their sandbox running, and
#: one who is not does not hold memory for an afternoon. Suspended, it
#: still resumes on its work.
IDLE_TTL_SECONDS = 60 * 60

#: How long an archive is kept unused before it is deleted, and the next
#: operation clones afresh.
ARCHIVE_TTL_SECONDS = 30 * 24 * 3600

#: How long a row may sit `archiving` before it is taken as having lost its
#: worker: past the archive task's own time limit.
STALE_ARCHIVING_SECONDS = 3 * 3600

#: How long an operation may hold a lease before it is taken as dead.
#:
#: Comfortably past the longest a worker will let one run: a chat
#: session's task is killed after four hours (`run_task_implementation`),
#: so anything still holding one after five is not running — it is a
#: lease whose worker went away without releasing it. Shorter, and a
#: long session would have its sandbox taken from under it.
#:
#: This is the difference between a sandbox that is busy and one that
#: looks busy forever. An open lease excuses a container from every
#: other pass, so without this a worker killed mid-operation leaves
#: one running with nothing that will ever collect it.
STALE_LEASE_SECONDS = 5 * 3600

#: How long a row may sit `pending` before it is taken as never
#: having started. Generously past the start itself, which waits
#: through an image pull and a health poll.
STRANDED_TTL_SECONDS = 1800


class SandboxReconciler:
    def __init__(
        self,
        *,
        service: SandboxService | None = None,
        engine: 'ContainerEngine | None' = None,
    ) -> None:
        self._service = service or SandboxService()
        self._engine = engine

    def run(self) -> dict[str, int]:
        """Every pass. Answers with what each one did, which is what a
        beat log is worth reading for."""
        result: dict[str, int] = {
            # First: a lease nobody closed excuses its container from
            # every pass below, so it has to stop being open before
            # anything else can see the container at all.
            'abandoned': self.close_abandoned(),
            'idle': self.suspend_idle(),
            'stale_archiving': self.recover_archiving(),
            'expired': self.expire_archives(),
            'bases_expired': ProjectBases(engine=self._engine, service=self._service).expire(),
            'stranded': self.fail_stranded(),
            'unbilled': ModelMeter().settle_unclaimed(),
            'put_away': 0, 'lost': 0, 'orphans': 0, 'orphan_disks': 0,
        }
        try:
            standing = self._find()
        except Exception as exc:
            # The two passes below both decide from a complete list of
            # what is running. Without one they would conclude that
            # everything is gone and mark live work lost, so they do
            # not run at all.
            logger.warning(
                'sandbox: cannot see the runtime, skipping the sweep — %s',
                exc,
            )
            return {**result, 'blind': 1}

        result['lost'] = self.mark_lost(standing)
        result['orphans'] = self.remove_orphans(standing)
        result['put_away'] = self.put_away_suspended()
        try:
            disks = self._engine_or_default().disks(sized=False)
        except Exception as exc:
            # Without the list it does not run, as the sweep above doesn't
            # without containers: an empty one would read as nothing to keep.
            logger.warning('sandbox: cannot list volumes, skipping them — %s', exc)
            return result
        result['orphan_disks'] = self.remove_orphan_disks(disks)
        if any(result.values()):
            logger.info('sandbox: reconciled %s', result)
        return result

    # ── the three drifts ───────────────────────────────────────────

    def close_abandoned(self) -> int:
        """Operations whose worker went away without releasing.

        A `finally` does not run when the process is killed, and this
        happens for ordinary reasons: a deploy, an OOM, a restart in
        the middle of a review. What it leaves is a lease that is
        still open, and an open lease is what "busy" means — so the
        container is excused from the idle pass, is not an orphan
        because its row is live, and is not lost because it is still
        running. Nothing would ever collect it.

        Closed and discarded together rather than left for the next
        pass, so the repair is one decision in one place and does not
        depend on how the passes happen to be ordered.
        """
        cutoff = timezone.now() - timedelta(seconds=STALE_LEASE_SECONDS)
        abandoned = (
            SandboxOperation.objects
            .filter(ended_at__isnull=True, created_at__lt=cutoff)
            .select_related('sandbox')
        )
        closed = 0
        for operation in abandoned:
            operation.ended_at = timezone.now()
            operation.save(update_fields=['ended_at', 'updated_at'])
            record = operation.sandbox
            if record.is_live:
                self._service.discard(
                    record,
                    engine=self._engine,
                    message=(
                        'The worker running this went away without '
                        'releasing it.'
                    ),
                )
            closed += 1
        if closed:
            logger.info('sandbox: closed %s abandoned lease(s)', closed)
        return closed

    def suspend_idle(self) -> int:
        """Containers standing with no lease and nobody coming yet:
        removed, their work kept for whoever comes."""
        cutoff = timezone.now() - timedelta(seconds=IDLE_TTL_SECONDS)
        idle = list(Sandbox.objects.filter(state=SandboxState.READY, last_used_at__lt=cutoff).without_open_lease())
        for record in idle:
            self._service.put_down(
                record, engine=self._engine_or_default(), message='Nothing used this sandbox, so it was taken away.',
            )
        return len(idle)

    def put_away_suspended(self) -> int:
        """Suspended sandboxes off their server: those suspended past
        `SANDBOX_SUSPENDED_HOURS`, and the oldest while all of them pass
        `SANDBOX_SUSPENDED_GB`. To the bucket when there is one, the
        archiving queued; with none, discarded. Never one leased, such as a
        base uploading. The volumes are measured only when there are any,
        and it is skipped when they cannot be, since the cap is on them."""
        cutoff = timezone.now() - timedelta(hours=settings.SANDBOX_SUSPENDED_HOURS)
        suspended = list(
            Sandbox.objects.filter(state=SandboxState.SUSPENDED).without_open_lease().order_by('last_used_at'),
        )
        if not suspended:
            return 0
        try:
            sizes = self._engine_or_default().disks()
        except Exception as exc:
            logger.warning('sandbox: cannot read volume sizes, leaving suspended boxes — %s', exc)
            return 0
        over = sum(sizes.get(str(record.pk), 0) for record in suspended) - settings.SANDBOX_SUSPENDED_GB * 1024 ** 3
        due = []
        for record in suspended:
            if record.last_used_at < cutoff or over > 0:
                due.append(record)
                over -= sizes.get(str(record.pk), 0)
        for record in due:
            self._put_away(record)
        return len(due)

    def _put_away(self, record: Sandbox) -> None:
        archives = SandboxArchives(engine=self._engine_or_default())
        if archives.available():
            archives.begin(record)
            return
        self._service.discard(
            record, engine=self._engine_or_default(),
            message='Nothing used this sandbox for a while, so it was taken away.',
        )

    def recover_archiving(self) -> int:
        """Rows `archiving` whose worker went away: `suspended` again, to be
        tried on a later pass."""
        return SandboxArchives(engine=self._engine).recover_stale(
            timezone.now() - timedelta(seconds=STALE_ARCHIVING_SECONDS),
        )

    def expire_archives(self) -> int:
        """Archives nobody came back to in a month: deleted."""
        cutoff = timezone.now() - timedelta(seconds=ARCHIVE_TTL_SECONDS)
        expired = list(Sandbox.objects.filter(state=SandboxState.ARCHIVED, last_used_at__lt=cutoff))
        for record in expired:
            self._service.discard(
                record, engine=self._engine_or_default(),
                message='Nothing used this sandbox for a month, so its work was deleted.',
            )
        return len(expired)

    def free_room(self) -> bool:
        """The least recently used sandbox nothing is working in, suspended
        so a new one can start on a full node. Only ever one with no open
        lease, so no session or run loses its machine, and its work is
        kept. Whether there was one."""
        record = (
            Sandbox.objects
            .filter(state=SandboxState.READY)
            .without_open_lease()
            .order_by('last_used_at')
            .first()
        )
        if record is None:
            return False
        self._service.put_down(record, engine=self._engine_or_default(), message='Its room was needed.')
        logger.info('reconciler: suspended %s to make room', record.container_name)
        return True

    def fail_stranded(self) -> int:
        """Rows that never got a container at all.

        `mark_lost` deliberately skips rows with no `ready_at`, because
        one written a second ago has not started yet and is not a
        fault. That left a real case uncovered: a worker killed part
        way through starting, or a queued start that never ran, leaves
        a row `pending` forever with nothing coming for it.

        Harmless — no container exists, and `acquire` only ever
        reuses `ready` rows — but a row in a state nothing will
        resolve is exactly what this class exists to prevent.
        """
        cutoff = timezone.now() - timedelta(seconds=STRANDED_TTL_SECONDS)
        # Since it was last touched, not made: a suspended row resuming is
        # `pending` again, and made long ago.
        stranded = Sandbox.objects.filter(
            state=SandboxState.PENDING,
            ready_at__isnull=True,
            updated_at__lt=cutoff,
        )
        projects = set(stranded.values_list('project_id', flat=True))
        failed = stranded.update(
            state=SandboxState.FAILED,
            ended_at=timezone.now(),
            message='This sandbox never started.',
        )
        self._tell(projects)
        return failed

    def mark_lost(self, standing: list | None = None) -> int:
        """Rows claiming a container the runtime does not have.

        Not `finished`: nobody decided this, and the difference is the
        only signal that something is wrong with a host.
        """
        found = self._find() if standing is None else standing
        alive = {handle.label(self._id_label()) for handle in found}
        lost = [
            record for record in Sandbox.objects.filter(
                state__in=LIVE_SANDBOX_STATES,
            )
            # A row written seconds ago may not have a container yet.
            .filter(ready_at__isnull=False)
            if str(record.pk) not in alive
        ]
        for record in lost:
            record.state = SandboxState.LOST
            record.ended_at = timezone.now()
            record.message = 'The container went away before it was done.'
            record.save(update_fields=[
                'state', 'ended_at', 'message', 'updated_at',
            ])
        self._tell({record.project_id for record in lost})
        for record in lost:
            SandboxMachines().publish(record)
        return len(lost)

    @staticmethod
    def _tell(project_ids: set) -> None:
        """The tabs showing who is working on these projects, since a run
        reads its sandbox's state."""
        from apps.sprints.services.live import ActiveRuns

        for project_id in project_ids:
            ActiveRuns().publish(project_id)

    def remove_orphans(self, standing: list | None = None) -> int:
        """Containers whose row is finished, or which have no row.

        The other direction, and the one that actually frees memory: a
        worker killed between starting a container and writing the row
        leaves something no query would ever find.
        """
        live = {
            str(pk) for pk in Sandbox.objects
            .filter(state__in=LIVE_SANDBOX_STATES)
            .values_list('pk', flat=True)
        }
        engine = self._engine_or_default()
        found = self._find() if standing is None else standing
        orphans = [
            handle for handle in found
            if handle.label(self._id_label()) not in live
        ]
        for handle in orphans:
            engine.remove(handle)
        return len(orphans)

    def remove_orphan_disks(self, disks: dict[str, int]) -> int:
        """Of `disks`, the server's volumes, those whose row keeps nothing:
        discarded, failed to start, or gone."""
        engine = self._engine_or_default()
        kept = {str(pk) for pk in Sandbox.objects.filter(state__in=ON_DISK_SANDBOX_STATES).values_list('pk', flat=True)}
        orphans = [ref_id for ref_id in disks if ref_id and ref_id not in kept]
        for ref_id in orphans:
            engine.remove_disk(ref_id)
        return len(orphans)

    # ── the runtime ────────────────────────────────────────────────

    def _find(self) -> list['ContainerHandle']:
        from services.developer.container.ref import OWNER_LABEL, OWNER_VALUE

        return self._engine_or_default().find(OWNER_LABEL, OWNER_VALUE)

    def _engine_or_default(self) -> 'ContainerEngine':
        if self._engine is None:
            from services.developer.container import ContainerEngine

            self._engine = ContainerEngine.default()
        return self._engine

    @staticmethod
    def _id_label() -> str:
        from services.developer.container.ref import ID_LABEL

        return ID_LABEL
