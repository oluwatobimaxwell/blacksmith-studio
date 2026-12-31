"""`SandboxService` — acquire a container, use it, release it.

The seam between a row and a running container. Everything about
persistence lives here; everything about containers lives in
`services/developer/container/`, which owns no models and knows
nothing about tickets.

The session rule is one line of this file: releasing an implementation
keeps the container, releasing a review discards it. That is what
makes an implementation and the review that follows share one
container while a re-review days later starts fresh.

A kept container nobody uses for a while is suspended rather than
discarded: removed, with the volume of its work kept, and started again
on that volume by the next operation that would have reused it.
"""

from __future__ import annotations

import logging
from contextlib import contextmanager
from typing import TYPE_CHECKING, Callable, Iterator

from django.db import transaction
from django.utils import timezone

from apps.sandboxes.enums import KEEPS_CONTAINER, OperationKind, SandboxImage, SandboxState
from apps.sandboxes.models import Sandbox, SandboxOperation
from apps.sandboxes.signals import sandbox_freed
from apps.sandboxes.services.machine_watch import MachineWatch
from apps.sandboxes.services.machines import SandboxMachines
from apps.sandboxes.services.model_gate import SandboxModelAccess
from apps.sandboxes.services.sidecar_token import SidecarToken
from apps.sandboxes.services.subject import SandboxSubject

if TYPE_CHECKING:
    # Imported for types only. Every use is behind a lazy import, so
    # this app keeps no load-time dependency on `services.developer`.
    from services.developer.container import (
        AgentSandbox,
        ContainerEngine,
        SandboxRef,
    )

    from apps.sprints.models import ProjectSession

    from apps.sandboxes.models import ProjectBase
    from apps.sandboxes.services.subject import Subject

logger = logging.getLogger(__name__)

__all__ = ['SandboxService']


class SandboxService:
    @contextmanager
    def session(
        self,
        *,
        subject: 'Subject',
        kind: str,
        ref_id: str = '',
        on_progress: Callable[[str], None] | None = None,
    ) -> Iterator['AgentSandbox']:
        """A sandbox for one operation, released whatever happens.

        Yields the `AgentSandbox`, so a caller writes
        `box.agent.watch(cwd=box.cwd, ...)` and never sees a row.

        `subject` is a ticket or a project, and everything about
        *where* follows from it: the project is the ticket's or the
        subject itself, the trees live under that project's checkout,
        and whether the tree may be written is a property of the kind
        of work. Passing those separately made it possible for them to
        disagree, and a workspace belonging to another project is not
        a mistake that announces itself — it is a container quietly
        mounted on the wrong repository.

        The `finally` is the point: a leaked lease makes a sandbox
        look busy forever, which stops the reconciler collecting it
        and stops the next operation reusing it.
        """
        operation, box = self.acquire(
            subject=subject, kind=kind, ref_id=ref_id,
            on_progress=on_progress,
        )
        try:
            yield box
        finally:
            self.release(operation, box=box)

    # ── acquiring ──────────────────────────────────────────────────

    def acquire(
        self,
        *,
        subject: 'Subject',
        kind: str,
        ref_id: str = '',
        commit_sha: str = '',
        on_progress: Callable[[str], None] | None = None,
    ) -> tuple[SandboxOperation, 'AgentSandbox']:
        """Reuse this session's container, resume its suspended one, or
        start one.

        Raises `ContainerError` if a container is needed and cannot be
        started, having marked the row `failed` first so the reconciler
        does not go looking for something that never existed.
        """
        target = SandboxSubject.of(subject)
        claimed = self._claim_reusable(target, kind, ref_id)
        if claimed is not None:
            existing, operation = claimed
            logger.info(
                'sandbox: %s reused for %s', existing.container_name, kind,
            )
            box = self.attach(existing)
            # Kept from an earlier operation, so its branches may have
            # moved since it cloned: a review would stand at a stale head.
            with self.through_gate(existing) as url:
                box.use_remote(url)
                box.fetch_all()
            return operation, box

        resumed = self._resume_suspended(target, kind, ref_id, on_progress)
        if resumed is not None:
            return resumed

        record = self._write_row(target)
        box = self.start(record, on_progress=on_progress)
        return self._lease(record, kind, ref_id), box

    def share(
        self, session: 'ProjectSession', *, kind: str, ref_id: str = '',
    ) -> tuple[SandboxOperation, 'AgentSandbox'] | None:
        """The chat's container while it is up, with a lease of its own beside any others: one more Claude Code
        session in it. A chat's container is kept while any lease is open and never removed when one closes, so each
        session holds it up for as long as it works. Today a review, reading the chat's branch as it stands; sub-sessions
        are to lease the same way (docs/sub-sessions.md). None when it is not up, and the caller starts one as usual."""
        record = (
            Sandbox.objects.filter(session=session, state=SandboxState.READY).exclude(endpoint='')
            .order_by('-last_used_at').first()
        )
        if record is None or self._is_outdated(record):
            return None
        logger.info('sandbox: %s shared with %s', record.container_name, kind)
        return self._lease(record, kind, ref_id, shared=True), self.attach(record)

    def request(
        self,
        *,
        subject: 'Subject',
        kind: str,
    ) -> Sandbox:
        """Ask for a sandbox without waiting for one.

        Writes the row and schedules the start, so a caller that must
        answer immediately — an HTTP request, anything holding a
        connection open — gets an id to watch rather than a minute of
        silence. The row's `state` is what it watches: `pending`
        becomes `ready`, or `failed` with a reason.

        `acquire` is the other half of this pair and is the one a
        worker wants: it is already off the request path, and it needs
        the container in hand rather than a promise of one.

        Scheduled explicitly rather than from a `post_save`, because
        `acquire` writes the same rows and starts them itself — a
        signal would give every run two starts, and telling the two
        cases apart would need a field on the model whose only job is
        to switch the signal off.
        """
        record = self._write_row(SandboxSubject.of(subject))
        transaction.on_commit(lambda: self._dispatch(record))
        return record

    @staticmethod
    def _dispatch(record: Sandbox) -> None:
        from apps.sandboxes.tasks import start_sandbox

        start_sandbox.delay(sandbox_id=str(record.pk))
        logger.info('sandbox: queued a start for %s', record.pk)

    def _write_row(self, target: SandboxSubject) -> Sandbox:
        """The row, and the place its tree will go.

        Written before the container so the container can be named
        after it, and so a worker that dies mid-start leaves something
        traceable rather than an untracked container.

        Nothing about where the tree goes: it goes inside the
        container, which does not exist yet and will clone it for
        itself.
        """
        record = Sandbox.objects.create(
            project=target.project,
            task=target.task,
            session=target.session,
            state=SandboxState.PENDING,
            image=SandboxImage.AGENT,
        )
        self.changed(record)
        return record

    def start(
        self,
        record: Sandbox,
        *,
        on_progress: Callable[[str], None] | None = None,
    ) -> 'AgentSandbox':
        """Start this row's container and mark it ready.

        Idempotent by way of `AgentSandbox.over`, which clears any
        container already carrying this row's name before starting —
        so a retried job replaces a half-started container rather than
        colliding with it.

        From the project's base when it has one, and a build of the next
        asked for at most daily.
        """
        from apps.sandboxes.services.project_bases import ProjectBases

        bases = ProjectBases(service=self)
        try:
            box = self._up_from(record, bases.restore(record, on_progress), on_progress)
        except Exception as exc:
            # Every failure, not only the expected one. Anything that
            # leaves here without marking the row keeps it `pending`,
            # and a pending row is live — so the reconciler will not
            # touch its container until the stranded TTL is up. We
            # know now; there is no reason to wait half an hour.
            record.state = SandboxState.FAILED
            record.message = str(exc)[:500]
            record.ended_at = timezone.now()
            record.save(update_fields=[
                'state', 'message', 'ended_at', 'updated_at',
            ])
            self.changed(record)
            raise

        # Where the tree starts, read once. Everything this sandbox
        # ever does is measured from here.
        record.base_sha = box.head_sha()
        system = box.system()
        record.os_name, record.kernel, record.arch = system.os_name, system.kernel, system.arch
        self._ready(record, box, 'base_sha', 'os_name', 'kernel', 'arch')
        bases.ask(record.project_id)
        return box

    def _up_from(
        self, record: Sandbox, base: 'ProjectBase | None', on_progress: Callable[[str], None] | None,
    ) -> 'AgentSandbox':
        """Up on the project's base, moved onto the default branch as it is
        now, as a fresh clone would stand; or, with no base, or one that will
        not do, cloned afresh."""
        if base is None:
            return self._up(record, on_progress)
        try:
            box = self._up(record, on_progress)
            box.start_on(base.branch)
            return box
        except Exception:
            logger.warning('sandbox: could not start %s from its base, cloning', record.container_name, exc_info=True)
        from services.developer.container import AgentSandbox, ContainerEngine

        engine = ContainerEngine.default()
        AgentSandbox.discard_for(self.ref_for(record), engine=engine)
        engine.remove_disk(str(record.pk))
        return self._up(record, on_progress)

    def _resume_suspended(
        self,
        target: SandboxSubject,
        kind: str,
        ref_id: str,
        on_progress: Callable[[str], None] | None,
    ) -> tuple[SandboxOperation, 'AgentSandbox'] | None:
        """This session's suspended or archived sandbox, started again on
        its kept work, and a lease on it. An archived one's work is brought
        back from the bucket first, and its archive deleted once it is up.
        None when it has none, and when it could not be resumed: it is then
        discarded and the caller starts afresh, so a broken volume or archive
        costs a clone, never the operation.

        Its clone point is kept: measured from anywhere else, its earlier
        commits would fall out of the change.
        """
        from apps.sandboxes.services.sandbox_archives import SandboxArchives

        record = self._claim_suspended(target)
        if record is None:
            return None
        archives = SandboxArchives()
        try:
            if record.archive_secret:
                (on_progress or (lambda _line: None))('Bringing its work back')
                archives.restore(record)
            box = self._up(record, on_progress)
        except Exception:
            logger.warning('sandbox: could not resume %s, starting afresh', record.pk, exc_info=True)
            self.discard(record, state=SandboxState.FAILED, message="Couldn't pick up where it left off, so the run started again.")
            return None
        self._ready(record, box)
        if record.archive_secret:
            archives.forget(record)
        logger.info('sandbox: %s resumed for %s', record.container_name, kind)
        return self._lease(record, kind, ref_id), box

    def _claim_suspended(self, target: SandboxSubject) -> Sandbox | None:
        """This session's suspended or archived sandbox, taken under the row's lock and
        marked `pending` so a second operation asking at once cannot take
        it too. `ready_at` is cleared until it is up again, as a fresh row's
        is: the reconciler leaves a row starting up alone."""
        owner = target.owner()
        if owner is None:
            return None
        with transaction.atomic():
            record = (
                Sandbox.objects.select_for_update(skip_locked=True)
                .filter(**owner, state__in=(SandboxState.SUSPENDED, SandboxState.ARCHIVED))
                .order_by('-created_at')
                .first()
            )
            if record is None:
                return None
            record.state = SandboxState.PENDING
            record.ready_at = None
            record.save(update_fields=['state', 'ready_at', 'updated_at'])
        self.changed(record)
        return record

    def _up(self, record: Sandbox, on_progress: Callable[[str], None] | None) -> 'AgentSandbox':
        """A container for this row, with the toolchains its tree needs."""
        box = self._started_with_room(record, on_progress)
        try:
            box.provide_toolchains(on_progress)
        except Exception:
            # Not a reason to refuse the run: the box installs what it
            # lacks for itself, only slower.
            logger.warning('sandbox: could not provide the toolchains of %s', record.container_name, exc_info=True)
        return box

    def _started_with_room(self, record: Sandbox, on_progress: Callable[[str], None] | None) -> 'AgentSandbox':
        """A container for this row, making room once when the node is full."""
        from services.developer.container import AtCapacity

        try:
            return self._started(record, on_progress)
        except AtCapacity:
            # A full node often holds sandboxes kept only in case they
            # are wanted again. One of those makes way, and this asks
            # once more; with none to take, it waits as before.
            from apps.sandboxes.services.reconciler import SandboxReconciler

            if not SandboxReconciler(service=self).free_room():
                raise
            return self._started(record, on_progress)

    def _ready(self, record: Sandbox, box: 'AgentSandbox', *also: str) -> None:
        """Mark the row up on `box`'s container, saving `also` with it."""
        record.state = SandboxState.READY
        record.container_id = box.handle.id
        record.endpoint = box.handle.endpoint
        record.ready_at = timezone.now()
        record.save(update_fields=['state', 'container_id', 'endpoint', 'ready_at', 'updated_at', *also])
        self.changed(record)

    def _started(self, record: Sandbox, on_progress: Callable[[str], None] | None) -> 'AgentSandbox':
        from dataclasses import replace

        from services.developer.container import AgentSandbox

        with self.through_gate(record) as url:
            return AgentSandbox.over(
                url,
                ref=self.ref_for(record),
                model_access=SandboxModelAccess(record),
                sidecar_token=SidecarToken.for_sandbox(record),
                on_progress=on_progress,
                # The role is the row's; resolving it to a reference
                # is the enum's. The container package keeps its own
                # fallback for callers outside Django, and this is
                # what overrides it.
                spec=replace(
                    AgentSandbox.default_spec(),
                    image=SandboxImage(record.image).reference,
                ),
            )

    # ── releasing ──────────────────────────────────────────────────

    def release(
        self,
        operation: SandboxOperation,
        *,
        box: 'AgentSandbox | None' = None,
    ) -> None:
        """Close the lease, and end the session if this was its last
        phase.

        Never raises. A release that throws leaves a lease open, and
        an open lease makes a sandbox busy forever: the reconciler
        will not collect it and the next operation will not reuse it.
        """
        try:
            idle = self._close(operation)
            # A chat's container is kept between its messages, whichever of its sessions leased it last (`share`).
            if operation.kind in KEEPS_CONTAINER or operation.sandbox.session_id is not None:
                if idle:
                    self._freed(operation.sandbox)
                return
            if not idle:
                # Another operation still holds it: the last one out removes it.
                return
            self.discard(operation.sandbox, box=box)
        except Exception:
            logger.exception(
                'sandbox: releasing %s failed', operation.sandbox_id,
            )

    def suspend(self, record: Sandbox, *, engine: 'ContainerEngine | None' = None) -> None:
        """Remove its container and keep the volume of its work, freeing
        its CPU and memory until an operation resumes it.

        The container goes first, for the reason `discard` gives: a row
        still `ready` over a removed container is one the reconciler
        notices and corrects.
        """
        box = self.attach(record, engine=engine)
        self.save_apps(record, box)
        self._suspended(record, box)

    def _suspended(self, record: Sandbox, box: 'AgentSandbox') -> None:
        box.suspend()
        record.state = SandboxState.SUSPENDED
        record.container_id = ''
        record.endpoint = ''
        record.save(update_fields=['state', 'container_id', 'endpoint', 'updated_at'])
        self.changed(record)

    def put_down(self, record: Sandbox, *, engine: 'ContainerEngine | None' = None, message: str = '') -> None:
        """Free a sandbox nothing is working in: suspended when someone may
        come back to it, discarded when nothing would."""
        if record.is_kept:
            self.suspend(record, engine=engine)
        else:
            self.discard(record, engine=engine, message=message)

    def free(self, record: Sandbox, *, message: str = '') -> None:
        """Put down a sandbox nothing is working in because a person asked, and say a machine may be free, so the run
        waiting longest gets it. `put_down` alone does not say so for one it suspends: the reconciler suspends one to
        start its own in the room, and a woken run would only be refused."""
        self.put_down(record, message=message)
        if record.state == SandboxState.SUSPENDED:
            self._freed(record)

    def discard(
        self,
        record: Sandbox,
        *,
        box: 'AgentSandbox | None' = None,
        engine: 'ContainerEngine | None' = None,
        state: str = SandboxState.FINISHED,
        message: str = '',
    ) -> None:
        """Take the container, the volume of its work and its archive away,
        and say so on the row.

        The container goes first. A row marked finished with a
        container still running is a stray nothing will look for; a
        container removed with the row still `ready` is one the
        reconciler will notice and correct.
        """
        box = box or self.attach(record, engine=engine)
        if not self.save_apps(record, box):
            # The apps' unsaved changes are the only copy: kept, suspended when it still runs, until a save has them.
            logger.warning('sandboxes: %s kept, not discarded: an app it works on is not saved', record.pk)
            if record.endpoint:
                self._suspended(record, box)
            return
        box.discard()
        if record.archive_secret:
            from apps.sandboxes.services.sandbox_archives import SandboxArchives

            SandboxArchives(engine=engine).forget(record)
        record.state = state
        record.message = message or record.message
        record.ended_at = timezone.now()
        record.save(update_fields=[
            'state', 'message', 'ended_at', 'updated_at',
        ])
        self._freed(record)
        self.changed(record)

    def save_apps(self, record: Sandbox, box: 'AgentSandbox', *, saved: bool | None = None) -> bool:
        """The apps a chat works on saved, while its container still answers, or `saved` as a run already found it:
        False when a change is left unsaved, which the row keeps until a later save has it. One that no longer runs
        is as its row says."""
        if record.session_id is None:
            return True
        if saved is None:
            if not record.endpoint:
                return not record.holds_unsaved_apps
            from apps.studio_apps.builds.app_chat_work import AppChatWork

            work = AppChatWork.of_owner(record.session)
            saved = work is None or work.save(box)
        if record.holds_unsaved_apps == saved:
            record.holds_unsaved_apps = not saved
            record.save(update_fields=['holds_unsaved_apps', 'updated_at'])
        return saved

    @staticmethod
    def changed(record: Sandbox) -> None:
        """A run reads `running` while its container starts, so the tabs
        showing who is working are told when a sandbox changes, and so is
        the ticket's page, which lists its sandboxes."""
        from apps.sprints.services.live import ActiveRuns

        ActiveRuns().publish(record.project_id)
        SandboxMachines().publish(record)

    def salvage(self, subject: 'Subject', *, branch: str, message: str, author: str, email: str = '') -> str:
        """Take back the sandbox a dead run's worker left behind.

        A worker killed mid-run never reaches the save a run makes on its
        way out, so what its agent wrote is still in the container and its
        lease is still open. The work of a lease that writes is pushed to
        `branch`, and every lease is closed with the container kept, so the
        run that carries on is given it. Answers the saved commit's sha, or ''.
        """
        saved = ''
        open_leases = SandboxOperation.objects.filter(
            **SandboxSubject.of(subject).owner('sandbox__'), sandbox__state=SandboxState.READY, ended_at__isnull=True,
        ).select_related('sandbox')
        for operation in open_leases:
            if operation.kind == OperationKind.IMPLEMENT and not saved:
                saved = self._save_from(operation.sandbox, branch=branch, message=message, author=author, email=email)
            if self._close(operation):
                self._freed(operation.sandbox)
        return saved

    def _save_from(self, record: Sandbox, *, branch: str, message: str, author: str, email: str = '') -> str:
        from apps.sandboxes.services.work_in_progress import WorkInProgress

        try:
            box = self.attach(record)
            with self.through_gate(record, branch=branch) as url:
                box.use_remote(url)
                return WorkInProgress.save(box, branch, message=message, author=author, **({'email': email} if email else {}))
        except Exception:
            logger.warning('sandbox: could not reach %s to save its work', record.pk, exc_info=True)
            return ''

    # ── pure-ish ───────────────────────────────────────────────────

    @staticmethod
    @contextmanager
    def through_gate(record: Sandbox, *, branch: str = '') -> Iterator[str]:
        """The git gate, for as long as the block takes, with a grant that
        can read this project's repository and push to `branch` alone:
        nothing, when there is none. A run that pushes as it goes opens its
        own grant, for its own branch."""
        from apps.sandboxes.services.git_gate import GitGrants

        grants = GitGrants()
        opened = grants.open(sandbox=record, branch=branch)
        try:
            yield opened.url
        finally:
            grants.revoke(opened.grant)

    @staticmethod
    def ref_for(record: Sandbox) -> 'SandboxRef':
        from services.developer.container import SandboxRef

        return SandboxRef(
            id=str(record.pk),
            # Context for whoever is reading `docker ps` at the time,
            # not for anything here.
            extra=(
                ('blacksmith.project', str(record.project_id)),
                ('blacksmith.task', getattr(record.task, 'code', '') or ''),
            ),
        )

    @staticmethod
    def _reusable(target: SandboxSubject) -> Sandbox | None:
        """This session's container, if it is still standing and holds
        the tree the caller wants.

        Matched on the commit as well as the ticket, because a
        container is only ever reused for the state its caller asked
        for. Without that, a re-review days later would find the
        original container, if the reconciler had not got to it first,
        and review code that is no longer what is on the branch.

        A sandbox with an open lease of its own is busy and is not offered
        (one shared beside it, as a review of a chat's change, is not), and
        one with no endpoint is a row something failed to finish
        writing — `ready` is supposed to mean reachable.

        One sandbox per ticket, and whatever asks next gets it: the
        review of a teammate's work happens inside the container that
        did the work, and a second attempt continues in the tree the
        first one left.

        That only holds because the base is the clone point rather
        than the current HEAD — see `Sandbox.base_sha`. Measured from
        HEAD, a reused container's earlier commits fall below the
        range and the run reports that it changed nothing.

        Only a ticket's or a project session's sandbox is reused. Any
        other project-level one belongs to neither: two unrelated questions
        about a codebase have no reason to share a container.

        Staleness is the TTL's job, not a condition here. A container
        idle past it is suspended, and a suspended one unused past its
        own is discarded, so a re-review days after the branch moved
        gets a fresh clone rather than an old tree.
        """
        owner = target.owner()
        if owner is None:
            return None
        found = Sandbox.objects.filter(**owner).up().without_open_lease(own_only=True).first()
        return found if found is not None and found.is_reusable else None

    def _claim_reusable(self, target: SandboxSubject, kind: str, ref_id: str) -> tuple[Sandbox, SandboxOperation] | None:
        """This session's container and a lease on it, taken together under
        the row's lock. Two operations asking at once would otherwise both
        find it free and share it: one moving the tree under the other, and
        its release removing the container while the other still works."""
        found = self._reusable(target)
        if found is None:
            return None
        with transaction.atomic():
            locked = (
                Sandbox.objects.select_for_update()
                .filter(pk=found.pk, state=SandboxState.READY)
                .without_open_lease(own_only=True)
                .first()
            )
            if locked is None:
                return None
            if self._is_outdated(locked):
                # Suspended on its kept work, so the resume that follows starts it on the current image.
                logger.info('sandbox: %s runs an older image, restarting it on the current one', locked.container_name)
                self.suspend(locked)
                return None
            return locked, self._lease(locked, kind, ref_id)

    def _is_outdated(self, record: Sandbox) -> bool:
        from services.developer.container import AgentSandbox

        return AgentSandbox.is_outdated(self.ref_for(record))

    @staticmethod
    def _lease(
        record: Sandbox, kind: str, ref_id: str, *, shared: bool = False,
    ) -> SandboxOperation:
        record.last_used_at = timezone.now()
        record.save(update_fields=['last_used_at', 'updated_at'])
        operation = SandboxOperation.objects.create(
            sandbox=record, kind=kind, ref_id=ref_id, shared=shared,
        )
        MachineWatch().start(record)
        SandboxMachines().publish(record)
        return operation

    @staticmethod
    def _close(operation: SandboxOperation) -> bool:
        """End the lease; answers whether nothing else holds the sandbox now."""
        operation.ended_at = timezone.now()
        operation.save(update_fields=['ended_at', 'updated_at'])
        Sandbox.objects.filter(pk=operation.sandbox_id).update(
            last_used_at=timezone.now(),
        )
        MachineWatch().stop(operation.sandbox_id)
        SandboxMachines().publish(operation.sandbox)
        return not SandboxOperation.objects.filter(sandbox_id=operation.sandbox_id, ended_at__isnull=True).exists()

    @staticmethod
    def _freed(record: Sandbox) -> None:
        transaction.on_commit(lambda: sandbox_freed.send(sender=Sandbox, sandbox=record))

    @classmethod
    def attach(
        cls, record: Sandbox, *, engine: 'ContainerEngine | None' = None,
    ) -> 'AgentSandbox':
        """A client for a container this process did not start.

        `engine` is threaded through rather than defaulted here so a
        caller holding one — the reconciler does — is not silently
        given a second.
        """
        from services.developer.container import AgentSandbox

        return AgentSandbox.attach(
            ref=cls.ref_for(record),
            endpoint=record.endpoint,
            container_id=record.container_id or record.container_name,
            engine=engine,
            # The container holds no model credential, so every client of
            # one reaches the model through the gate.
            model_access=SandboxModelAccess(record),
            sidecar_token=SidecarToken.for_sandbox(record),
        )
