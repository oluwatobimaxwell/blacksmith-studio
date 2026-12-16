"""`ProjectCodebaseSnapshot` — whether a project's checkout is on
disk, and where it landed.

One row per project, updated in place. It used to carry a prose
narrative an LLM wrote about the repository, which planning read
instead of reading the code. Everything reads the code now, so what
is left here is the state of the clone: is it there, at which commit,
as of when, and why not.
"""

from django.db import models

from utils.models import BaseModel


class SnapshotStatus(models.TextChoices):
    PENDING = 'pending', 'Pending'
    READY = 'ready', 'Ready'
    FAILED = 'failed', 'Failed'


class ProjectCodebaseSnapshot(BaseModel):
    project = models.OneToOneField(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='codebase_snapshot',
    )

    status = models.CharField(
        max_length=16,
        choices=SnapshotStatus.choices,
        default=SnapshotStatus.PENDING,
    )

    commit_sha = models.CharField(max_length=64, blank=True, default='')

    branch = models.CharField(max_length=255, blank=True, default='')
    """Branch the checkout is sitting on, as of `captured_at`.

    Stored rather than asked of GitHub, because the two answer
    different questions: GitHub knows today's default branch, this
    knows what is actually on disk and being read. Blank for a
    detached checkout, and for every snapshot taken before this
    field existed."""
    """Resolved HEAD sha the checkout is sitting at."""

    captured_at = models.DateTimeField(null=True, blank=True)
    """When the checkout was last made current. Shown as "synced";
    nothing gates on it, because every job that needs the checkout
    refreshes it on the way in."""

    failure_reason = models.TextField(blank=True, default='')
    """Populated on FAILED status so the UI / logs can surface why
    (no GitHub connection, clone permission denied, a timeout)."""

    tech_stack = models.JSONField(default=list, blank=True)
    """What the checkout is built with, as `ProjectTechStack` read it off
    its manifests: `{key, name, kind}` per technology, most basic first.
    Kept here so a project list does not walk a volume per project."""

    task_id = models.CharField(max_length=64, blank=True, default='')
    """Celery task id of the currently-running study, when the row is
    `PENDING`. Populated at dispatch time so a user-initiated cancel
    can `revoke(terminate=True)` the underlying worker."""

    def __str__(self) -> str:
        return f'Snapshot[{self.status}] for project {self.project_id}'
