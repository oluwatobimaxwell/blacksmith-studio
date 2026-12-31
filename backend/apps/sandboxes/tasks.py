"""Sandbox work that belongs on a worker.

Starting one out of band, for a caller that must answer immediately —
it writes the row and schedules `start_sandbox`, where a caller
already on a worker calls `acquire` and skips it. Taking one away on
request, which is how a person stops a run. And the periodic
reconcile, which is the only thing that ever takes a stray away.

All routed to the `codebase` queue: that is the container holding the
Docker API, and none of them has anywhere else to run.
"""

from __future__ import annotations

import logging

from celery import shared_task

from apps.projects.models.enums.file_encoding import FileEncoding

logger = logging.getLogger(__name__)

__all__ = [
    'read_machine', 'sync_branch', 'discard_task_sandboxes', 'rebuild_task_sandbox', 'reconcile_sandboxes', 'start_sandbox',
]


@shared_task(
    name='sandboxes.start',
    queue='codebase',
    # Pulling an image the first time is the slow case. Comfortably
    # past the health poll the start itself waits through.
    soft_time_limit=600,
    time_limit=660,
)
def start_sandbox(*, sandbox_id: str) -> dict:
    """Bring up the container this row is waiting for.

    Answers rather than raises. Everything worth knowing is written to
    the row — a `failed` state carries the reason — and a Celery
    traceback is not something the person watching a `pending` row can
    act on.
    """
    from apps.sandboxes.enums import SandboxState
    from apps.sandboxes.models import Sandbox
    from apps.sandboxes.services import SandboxService

    record = Sandbox.objects.filter(pk=sandbox_id).first()
    if record is None:
        logger.warning('sandbox: no row %s to start', sandbox_id)
        return {'ok': False, 'reason': 'no_row'}

    if record.state != SandboxState.PENDING:
        # A retry after the first attempt already succeeded, or a row
        # somebody discarded while this sat in the queue. Neither is
        # an error and neither should start a second container.
        logger.info(
            'sandbox: %s is already %s, not starting', sandbox_id,
            record.state,
        )
        return {'ok': record.state == SandboxState.READY,
                'state': record.state}

    try:
        SandboxService().start(record)
    except Exception as exc:  # noqa: BLE001 — the row carries the reason
        logger.exception('sandbox: could not start %s', sandbox_id)
        return {'ok': False, 'reason': str(exc)[:200]}

    return {'ok': True, 'state': record.state}


@shared_task(
    name='sandboxes.reconcile',
    queue='codebase',
    # Four label queries and a handful of removals. The work is in
    # the Docker API, and there is rarely anything to do.
    soft_time_limit=120,
    time_limit=180,
)
def reconcile_sandboxes() -> dict:
    """Make the table and the runtime agree.

    The only thing that ever removes a container nobody released: a
    worker killed mid-run takes its `finally` with it, a session whose
    second half never arrived leaves one standing, and a rebooted node
    leaves rows claiming containers that are gone. Without this on a
    schedule the reconciler is correct and never runs — which is what
    it was, and what left a container up for the best part of an hour.

    Returns immediately when sandboxes are switched off, so the
    feature stays dark-shippable and production does not log a failed
    reach for a Docker socket it was never given.
    """
    from django.conf import settings

    if not settings.AGENT_SANDBOXES_ENABLED:
        return {'ok': True, 'reason': 'disabled'}

    from apps.sandboxes.services import SandboxReconciler

    try:
        return {'ok': True, **SandboxReconciler().run()}
    except Exception as exc:  # noqa: BLE001 — a sweep must not crash beat
        logger.exception('sandbox: reconcile failed')
        return {'ok': False, 'reason': str(exc)[:200]}


@shared_task(
    name='sandboxes.archive',
    queue='transfer',
    # The upload of a few GB on a slow link. The reconciler takes a row
    # still `archiving` after three hours as having lost its worker.
    soft_time_limit=2 * 3600,
    time_limit=2 * 3600 + 300,
)
def archive_sandbox(sandbox_id: str) -> dict:
    """Move a suspended sandbox's work to the bucket. Queued by the
    reconciler, which marked the row `archiving`."""
    from apps.sandboxes.enums import SandboxState
    from apps.sandboxes.models import Sandbox
    from apps.sandboxes.services import SandboxArchives

    record = Sandbox.objects.filter(pk=sandbox_id, state=SandboxState.ARCHIVING).first()
    if record is None:
        return {'ok': True, 'reason': 'not_archiving'}
    return {'ok': SandboxArchives().archive(record)}


@shared_task(
    name='sandboxes.build_project_base',
    queue='transfer',
    # A clone or a fetch, the toolchains, and each folder's install, each
    # bounded by the launcher, then the upload.
    soft_time_limit=2 * 3600,
    time_limit=2 * 3600 + 300,
)
def build_project_base(project_id: str) -> dict:
    """Build a project's base and put it in the bucket. Queued, at most
    daily, when a fresh sandbox starts for the project."""
    from apps.projects.models import Project

    from apps.sandboxes.services import ProjectBases

    project = Project.objects.filter(pk=project_id).first()
    if project is None:
        return {'ok': False, 'reason': 'no_project'}
    return {'ok': True, 'built': ProjectBases().build(project)}


@shared_task(
    name='sandboxes.free',
    queue='codebase',
    # Saving its apps, then removing a container or its volume.
    soft_time_limit=120,
    time_limit=180,
)
def free_sandbox(*, sandbox_id: str) -> dict:
    """Free a sandbox a person asked to: put down, as the reconciler puts one down, if nothing works in it by now."""
    from apps.sandboxes.enums import SandboxState
    from apps.sandboxes.models import Sandbox
    from apps.sandboxes.services import SandboxService

    record = Sandbox.objects.filter(pk=sandbox_id, state=SandboxState.READY).without_open_lease().first()
    if record is None:
        logger.info('sandbox: %s is in use or already down, not freed', sandbox_id)
        return {'ok': False, 'reason': 'in_use_or_down'}
    try:
        SandboxService().free(record, message='Freed by request.')
    except Exception as exc:  # noqa: BLE001 — the reconciler corrects the row
        logger.exception('sandbox: could not free %s', sandbox_id)
        return {'ok': False, 'reason': str(exc)[:200]}
    return {'ok': True, 'state': record.state}


@shared_task(
    name='sandboxes.discard_for_task',
    queue='codebase',
    # Removing a container and writing a row. Nothing here waits on a
    # pull or a health poll.
    soft_time_limit=120,
    time_limit=180,
)
def discard_task_sandboxes(*, task_id: str = '', session_id: str = '') -> dict:
    """Take away every container this ticket, or this project session, still has.

    How a stop actually stops. The worker running the ticket is
    blocked on a stream from the agent inside the container, and
    nothing it checks between steps would be reached for minutes —
    removing the container is what ends it.

    Every live row rather than one: a ticket should only ever have a
    single session, but a stop is the moment to be sure, and a second
    container left standing would be charged for until the reconciler
    noticed.

    Leases are left alone. The worker holding one is about to find a
    dead stream and release it in its own `finally`, and a lease
    closed underneath it would say the session ended cleanly.
    """
    from django.conf import settings

    if not settings.AGENT_SANDBOXES_ENABLED:
        return {'ok': True, 'reason': 'disabled'}

    from apps.sandboxes.enums import KEPT_SANDBOX_STATES, SandboxState
    from apps.sandboxes.models import Sandbox
    from apps.sandboxes.services import SandboxService

    records = list(Sandbox.objects.filter(
        **({'task_id': task_id} if task_id else {'session_id': session_id}), state__in=KEPT_SANDBOX_STATES,
    ))
    if not records:
        return {'ok': True, 'discarded': 0}

    service = SandboxService()
    discarded = 0
    for record in records:
        try:
            service.discard(
                record,
                state=SandboxState.FINISHED,
                message='Stopped by request.',
            )
            discarded += 1
        except Exception:  # noqa: BLE001 — the sweeper collects the rest
            logger.exception('sandbox: could not discard %s', record.pk)

    logger.info(
        'sandbox: discarded %s container(s) for %s', discarded, task_id or session_id,
    )
    return {'ok': True, 'discarded': discarded}


@shared_task(
    name='sandboxes.rebuild_for_task',
    queue='codebase',
    soft_time_limit=120,
    time_limit=180,
)
def rebuild_task_sandbox(*, task_id: str = '', session_id: str = '') -> dict:
    """Take away the ticket's sandbox, or the project session's, and start a fresh one in its place.

    One job rather than a discard and a start queued apart: the discard
    takes every live sandbox the ticket has, and a start that ran first
    would be taken with them. The fresh one comes up with no session on
    it, and the ticket's next session picks it up; nobody using it for an
    hour lets the reconciler take it away.
    """
    from django.conf import settings

    if not settings.AGENT_SANDBOXES_ENABLED:
        return {'ok': True, 'reason': 'disabled'}

    from apps.sprints.models import ProjectSession, Task

    from apps.sandboxes.enums import OperationKind
    from apps.sandboxes.services import SandboxService

    discarded = discard_task_sandboxes(task_id=task_id, session_id=session_id)
    if task_id:
        subject = Task.objects.select_related('sprint__project').filter(pk=task_id).first()
    else:
        subject = ProjectSession.objects.select_related('project').filter(pk=session_id).first()
    if subject is None:
        return {'ok': False, 'reason': 'no_task'}
    record = SandboxService().request(subject=subject, kind=OperationKind.IMPLEMENT)
    logger.info('sandbox: rebuilt %s as %s', task_id or session_id, record.pk)
    return {'ok': True, 'discarded': discarded.get('discarded', 0), 'sandbox': str(record.pk)}


@shared_task(name='sandboxes.read_machine', queue='codebase', soft_time_limit=90, time_limit=120)
def read_machine(*, task_id: str = '', session_id: str = '', tree_only: bool = False) -> dict:
    """Read the ticket's or the project session's sandbox as the studio shows it, where it stands against GitHub and
    its tree, and send both; its tree alone after an edit."""
    from apps.sprints.utils.subject_ids import subject_by_id

    from apps.sandboxes.services import MachineReads

    subject = subject_by_id(task_id=task_id, session_id=session_id)
    if subject is None:
        return {'ok': False, 'reason': 'no_task'}
    MachineReads.read(subject, tree_only=tree_only)
    return {'ok': True}


@shared_task(name='sandboxes.save_file', queue='codebase', soft_time_limit=15, time_limit=20)
def save_file(
    *,
    save_id: str,
    path: str,
    content: str,
    opened_sha: str,
    encoding: str = FileEncoding.UTF8,
    user_id: str = '',
    app_id: str = '',
    task_id: str = '',
    session_id: str = '',
) -> dict:
    """Write a file a person edited into the ticket's or the project session's sandbox, the repository's or one of a
    Studio app the chat works on, and send how it went."""
    from django.contrib.auth import get_user_model

    from apps.sprints.utils.subject_ids import subject_by_id
    from apps.studio_apps.models import App

    from apps.sandboxes.services import FileSaves

    subject = subject_by_id(task_id=task_id, session_id=session_id)
    app = App.objects.select_related('publisher').filter(pk=app_id).first() if app_id else None
    if subject is None or (app_id and app is None):
        return {'ok': False, 'reason': 'no_task'}
    requester = get_user_model().objects.filter(pk=user_id, is_active=True).first() if user_id else None
    outcome = FileSaves().save(
        subject,
        save_id=save_id,
        path=path,
        content=content,
        opened_sha=opened_sha,
        requester=requester,
        app=app,
        encoding=encoding,
    )
    return {'ok': True, 'outcome': outcome}


@shared_task(name='sandboxes.sync_branch', queue='codebase', soft_time_limit=120, time_limit=180)
def sync_branch(*, task_id: str = '', session_id: str = '') -> dict:
    """Bring the ticket's or the project session's sandbox and its branch on GitHub in step, and send where they
    stand after, with its tree: which of its files GitHub lacks has changed."""
    from apps.sprints.utils.subject_ids import subject_by_id

    from apps.sandboxes.services import BranchSync, SandboxCode

    task = subject_by_id(task_id=task_id, session_id=session_id)
    if task is None:
        return {'ok': False, 'reason': 'no_task'}
    synced = BranchSync().sync(task)
    SandboxCode().read(task)
    return {'ok': True, 'sync': synced}
