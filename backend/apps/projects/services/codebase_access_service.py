"""`CodebaseAccessService` — composes the agent-codebase-access
status panel + handles the rebuild and probe actions surfaced by the
"Codebase access" section in project settings.

Status pulls from three sources:
  * `Project.repo_full_name` — the repo link.
  * `Project.github_installation_id` — App install. The clone path
    mints a fresh installation token per study run, so this gate is
    both necessary and sufficient for agents to read the repo.
  * `ProjectCodebaseSnapshot` — last study run (status + captured_at).

The user's OAuth connection (`GithubConnection`) is NOT a gate here:
the sandbox build switched to App-installation-token auth so a
working install is enough — no per-user OAuth session needed.

Rebuild fires the `run_sandbox_build` Celery task on the
`codebase` queue (consumed by the codebase-explorer container) and
flips the snapshot to PENDING so the FE can render a spinner
immediately.

Probe runs the *real* `ListDirTool` against the project root — same
code path the chat agent uses. A green probe means the agent can
read the repo end-to-end; a red probe carries the typed `reason` the
locator returned so the FE can render an honest hint.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime

from apps.projects.models import Project
from apps.users.models import CustomUser

from apps.projects.services.codebase_events import CodebaseEvents


@dataclass(frozen=True)
class CodebaseAccessStatus:
    repo_linked: bool
    app_installed: bool
    # 'missing' when no snapshot row exists yet; otherwise mirrors
    # `ProjectCodebaseSnapshot.status` (pending | ready | failed).
    snapshot_state: str
    captured_at: datetime | None
    commit_sha: str
    # Branch the checkout is on. Blank for a detached checkout and
    # for snapshots taken before it was recorded.
    branch: str
    failure_reason: str
    # True when every gate is green AND the snapshot is ready. Tools
    # only succeed in that state; the FE uses this for the headline
    # "ready / not ready" badge.
    is_ready: bool


@dataclass(frozen=True)
class CodebaseProbeResult:
    ok: bool
    # Mirrors the typed reasons the codebase tools use: 'ok',
    # 'no_repo_connected', 'sandbox_not_built_yet', 'not_found',
    # 'read_error', etc. The FE branches on this for the hint copy.
    reason: str
    message: str
    entries: list[dict] = field(default_factory=list)
    total: int = 0


class CodebaseAccessService:
    def status(
        self, *, project: Project, user: CustomUser,
    ) -> CodebaseAccessStatus:
        del user  # reserved for future per-user gates; not used today

        repo_linked = bool(project.repo_full_name)
        app_installed = bool(project.github_installation_id)

        snapshot = getattr(project, 'codebase_snapshot', None)
        if snapshot is None:
            snapshot_state = 'missing'
            captured_at = None
            commit_sha = ''
            branch = ''
            failure_reason = ''
        else:
            snapshot_state = snapshot.status
            captured_at = snapshot.captured_at
            commit_sha = snapshot.commit_sha
            branch = snapshot.branch
            failure_reason = snapshot.failure_reason

        is_ready = (
            repo_linked
            and app_installed
            and snapshot_state == 'ready'
        )

        return CodebaseAccessStatus(
            repo_linked=repo_linked,
            app_installed=app_installed,
            snapshot_state=snapshot_state,
            captured_at=captured_at,
            commit_sha=commit_sha,
            branch=branch,
            failure_reason=failure_reason,
            is_ready=is_ready,
        )

    def queue_rebuild(self, *, project: Project, triggered_by=None) -> None:
        """Flip the snapshot to PENDING and enqueue the build.

        Stamps the resulting Celery `task_id` on the snapshot so a
        user-initiated cancel can revoke the underlying worker. The FE
        polls `status()` to learn when the checkout is current.

        `triggered_by` is the member who asked for it, carried so the
        clone runs under their credential where that matters."""
        from apps.ai.tasks.build_sandbox import run_sandbox_build
        from apps.scaffolds.services import ScaffoldRunner
        from apps.projects.models.project_codebase_snapshot import (
            ProjectCodebaseSnapshot,
            SnapshotStatus,
        )

        ScaffoldRunner.owe_again(project)
        snapshot, _ = ProjectCodebaseSnapshot.objects.update_or_create(
            project=project,
            defaults={
                'status': SnapshotStatus.PENDING,
                'failure_reason': '',
                'task_id': '',
            },
        )
        result = run_sandbox_build.delay(
            str(project.id),
            triggered_by_user_id=(
                triggered_by.pk if triggered_by is not None else None
            ),
        )
        task_id = getattr(result, 'id', None)
        ProjectCodebaseSnapshot.objects.filter(pk=snapshot.pk).update(
            task_id=str(task_id) if isinstance(task_id, str) else '',
        )

    def cancel_rebuild(self, *, project: Project) -> bool:
        """Cancel a PENDING build — the escape hatch for the
        "Building…" banner when a run is stuck. Revokes the
        underlying Celery task (best-effort) and flips the snapshot
        row to FAILED so the FE flips out of the pending state and
        offers the retry CTA.

        Returns True when a cancel actually happened, False when the
        snapshot wasn't PENDING (no-op — the caller can decide
        whether that's a 409 or a silent success)."""
        from apps.projects.models.project_codebase_snapshot import (
            ProjectCodebaseSnapshot,
            SnapshotStatus,
        )
        from apps.scaffolds.services.scaffold_lock import ScaffoldLock

        snapshot = getattr(project, 'codebase_snapshot', None)
        if snapshot is None or snapshot.status != SnapshotStatus.PENDING:
            return False
        if snapshot.task_id:
            try:
                from celery.result import AsyncResult

                AsyncResult(snapshot.task_id).revoke(terminate=True)
            except Exception:  # pragma: no cover — best-effort revoke
                # Broker unreachable / worker already gone. The DB
                # flip below is the actual escape hatch; the revoke
                # is only useful if a worker is still holding the
                # task.
                pass
        ScaffoldLock(project.pk).clear()
        ProjectCodebaseSnapshot.objects.filter(pk=snapshot.pk).update(
            status=SnapshotStatus.FAILED,
            failure_reason='Cancelled by user.',
            task_id='',
        )
        CodebaseEvents.snapshot_changed(project.pk)
        return True

    def remove_codebase(self, *, project: Project, triggered_by=None) -> None:
        """Remove the checkout entirely — cancels any in-flight build,
        drops the snapshot row, and enqueues deletion of the on-disk
        clone on the `codebase` queue (the only place the workspace is
        writable). Afterwards the project reads as never-built; a later
        rebuild re-clones from scratch.

        Non-destructive to the user's GitHub repo — this only clears the
        server-side clone, which a rebuild recreates."""
        del triggered_by  # reserved for a future "removed by" notice
        from apps.ai.tasks.remove_codebase import run_codebase_remove
        from apps.projects.models.project_codebase_snapshot import (
            ProjectCodebaseSnapshot,
            SnapshotStatus,
        )

        snapshot = getattr(project, 'codebase_snapshot', None)
        # Cancel an in-flight build first so it can't re-populate the
        # clone we're about to delete (best-effort revoke).
        if (
            snapshot is not None
            and snapshot.status == SnapshotStatus.PENDING
            and snapshot.task_id
        ):
            try:
                from celery.result import AsyncResult

                AsyncResult(snapshot.task_id).revoke(terminate=True)
            except Exception:  # pragma: no cover — best-effort revoke
                pass

        # Drop the DB snapshot so status flips to 'missing' immediately,
        # then delete the clone where /workspace is writable.
        ProjectCodebaseSnapshot.objects.filter(project=project).delete()
        CodebaseEvents.snapshot_changed(project.pk)
        run_codebase_remove.delay(str(project.id))

    def probe(
        self, *, project: Project, user: CustomUser,
    ) -> CodebaseProbeResult:
        """Fire the real ListDirTool against the project root. Same
        path the chat agent walks; a green response is a real
        end-to-end 'yes the agent can read this repo'."""
        from apps.ai.framework.context import AgentContext
        from studio.agent.bridge import FrameworkTool
        from studio.agent.tools.code.list_dir import ListDirTool

        ctx = AgentContext(user=user, project=project)
        result = FrameworkTool.of(ListDirTool)().handle(ctx, path='.')

        if result.get('ok'):
            entries = result.get('entries') or []
            return CodebaseProbeResult(
                ok=True,
                reason='ok',
                message=(
                    f'Agent can read the repo — {len(entries)} '
                    'top-level entries.'
                ),
                entries=entries,
                total=int(result.get('total') or len(entries)),
            )
        return CodebaseProbeResult(
            ok=False,
            reason=str(result.get('reason') or 'unknown'),
            message=str(result.get('message') or ''),
        )
