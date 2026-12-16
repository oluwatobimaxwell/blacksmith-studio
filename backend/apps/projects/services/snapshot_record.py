"""`SnapshotRecord` — the state of a project's checkout, written down.

Every status transition lives here, so `pending` → `ready` → `failed`
cannot be spelled differently in two places. The row is one per
project and is created on first use.

It used to live inside the sandbox's `study/` package and carry the
prose an LLM wrote about the repository. There is no prose now: a
sandbox is a clone, the row says whether that clone succeeded and
where it landed, and everything that wants to know what is *in* the
repository reads the repository.
"""

from __future__ import annotations

from django.utils import timezone

from apps.projects.models import Project, ProjectCodebaseSnapshot
from apps.projects.models.project_codebase_snapshot import SnapshotStatus

from apps.projects.services.codebase_events import CodebaseEvents

__all__ = ['SnapshotRecord']


class SnapshotRecord:
    def __init__(self, project: Project) -> None:
        self._project = project
        self._row: ProjectCodebaseSnapshot | None = None

    @property
    def row(self) -> ProjectCodebaseSnapshot:
        if self._row is None:
            self._row, _ = ProjectCodebaseSnapshot.objects.get_or_create(
                project=self._project,
            )
        return self._row

    def mark_pending(self, *, task_id: str | None = None) -> None:
        """Working on it. The task id is left alone unless one is
        given: whoever queued the rebuild stamped the id that a cancel
        revokes, and blanking it here would make Cancel a no-op that
        flips the row to failed while the worker carries on and flips
        it back."""
        fields: dict = {
            'status': SnapshotStatus.PENDING, 'failure_reason': '',
        }
        if task_id is not None:
            fields['task_id'] = task_id
        self._save(**fields)

    def mark_ready(
        self, *, head_sha: str, branch: str = '', tech_stack: list[dict] | None = None,
    ) -> None:
        """The checkout is present and current at this commit, and built
        with `tech_stack` when that was read."""
        fields: dict = {} if tech_stack is None else {'tech_stack': tech_stack}
        self._save(
            **fields,
            status=SnapshotStatus.READY,
            commit_sha=head_sha,
            branch=branch,
            captured_at=timezone.now(),
            failure_reason='',
            task_id='',
        )

    def mark_failed(self, reason: str) -> None:
        self._save(status=SnapshotStatus.FAILED,
                   failure_reason=reason[:2000], task_id='')

    def _save(self, **fields) -> None:
        row = self.row
        for name, value in fields.items():
            setattr(row, name, value)
        row.save(update_fields=[*fields, 'updated_at'])
        CodebaseEvents.snapshot_changed(self._project.pk)
