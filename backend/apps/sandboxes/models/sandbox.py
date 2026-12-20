"""`Sandbox` — one ephemeral container, as a row.

The row exists so that a container can be found by something that did
not create it. That is not a convenience: a review is dispatched as
its own Celery task after the implementation's transaction commits,
possibly on another worker, and a `ReviewRound` does not exist until a
review has already posted. There is no operation row to look a
container up by, and no in-process handle that survives the gap. This
table is the only handle that does.

The id is also the container's name, which makes the name unique by
construction and stops it depending on which operation happened to
start the session.

What is written here is a *claim*. The runtime is the truth: a node
reboot kills containers and leaves rows saying `ready`. Reconciling
the two is `SandboxReconciler`'s job, and every field below is chosen
so that it can — the container id to remove by, the endpoint to reach
by, and the timestamps to decide staleness by.
"""

from __future__ import annotations

from django.db import models
from django.utils import timezone

from utils.models import BaseModel

from apps.sandboxes.enums import LIVE_SANDBOX_STATES, SandboxImage, SandboxState
from apps.sandboxes.models.sandbox_queryset import SandboxQuerySet

__all__ = ['Sandbox']


class Sandbox(BaseModel):
    objects = SandboxQuerySet.as_manager()

    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='sandboxes',
    )
    #: The ticket this session is about. Null for a sandbox started
    #: for something that is not a ticket at all, which nothing does
    #: yet and which this should not prevent.
    task = models.ForeignKey(
        'sprints.Task',
        on_delete=models.CASCADE,
        related_name='sandboxes',
        null=True,
        blank=True,
    )
    #: The branches pushed from here that are still there: the only ones a run may delete.
    pushed_branches = models.JSONField(default=list, blank=True)
    #: The project session this is for, when it is about no ticket: kept for its next message like a ticket's.
    session = models.ForeignKey(
        'sprints.ProjectSession',
        on_delete=models.CASCADE,
        related_name='sandboxes',
        null=True,
        blank=True,
    )
    state = models.CharField(
        max_length=16,
        choices=SandboxState.choices,
        default=SandboxState.PENDING,
    )

    #: Which image this runs, as a role. The reference it resolves
    #: to is read from the environment when the container starts,
    #: because a tag moves with every deploy and one written months
    #: ago would name an image that may no longer exist.
    image = models.CharField(
        max_length=16,
        choices=SandboxImage.choices,
        default=SandboxImage.AGENT,
    )
    #: The runtime's own id, which is what `remove` is given. Distinct
    #: from this row's id: one is ours and one is Docker's, and a row
    #: whose container was replaced would otherwise have no way to say
    #: so.
    container_id = models.CharField(max_length=128, blank=True, default='')
    #: Where to reach it. Recorded rather than rebuilt, because how a
    #: container is addressed is the engine's answer and a Pod's is
    #: not its name.
    endpoint = models.CharField(max_length=255, blank=True, default='')

    #: The commit the tree was cloned at, recorded once when the
    #: container starts.
    #:
    #: Everything this sandbox does is measured from here, and that is
    #: what makes one container per task work. A second run finds the
    #: first one's commits already in the tree; measured from the
    #: clone point they are still part of the change, where measured
    #: from the current HEAD they would be invisible and the run would
    #: report that it had changed nothing. Which is precisely what
    #: happened.
    base_sha = models.CharField(max_length=40, blank=True, default='')

    #: The operating system it runs, read once when it starts: the
    #: distribution, the kernel and the processor architecture.
    os_name = models.CharField(max_length=120, blank=True, default='')
    kernel = models.CharField(max_length=120, blank=True, default='')
    arch = models.CharField(max_length=32, blank=True, default='')

    #: Why it failed, or why it was lost. Plain enough to put in front
    #: of somebody, because it ends up in a ticket thread.
    message = models.TextField(blank=True, default='')

    #: Its volume, or its archive, holds changes to a Studio app that could not be saved: the only copy, so nothing
    #: takes it away until a later save has them.
    holds_unsaved_apps = models.BooleanField(default=False)

    #: The key its archive is sealed with, itself sealed with the
    #: instance's. Set while it is archived, forgotten when it comes back
    #: or is deleted: a leaked archive opens one box at most.
    archive_secret = models.TextField(blank=True, default='')
    archived_at = models.DateTimeField(null=True, blank=True)

    ready_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    #: Last time anything used it. What idle is measured from, and the
    #: reason a container left behind by a review that never arrived
    #: does not sit on a node forever.
    last_used_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['state', 'last_used_at']),
            models.Index(fields=['task', 'state']),
        ]

    def __str__(self) -> str:
        return f'{self.container_name} ({self.state})'

    @property
    def container_name(self) -> str:
        """What the container is called. Derived here as well as in
        `SandboxRef` so a row can name itself without importing the
        sandbox package — the two agree by testing, not by hope."""
        return f'bsx-{self.pk}'

    @property
    def is_kept(self) -> bool:
        """Kept for a ticket or a project session, which may come back to it.
        A project's own, such as a scan's or a base build's, is for nobody."""
        return self.task_id is not None or self.session_id is not None

    @property
    def is_live(self) -> bool:
        """Whether this row still claims a container."""
        return self.state in LIVE_SANDBOX_STATES

    @property
    def is_reusable(self) -> bool:
        return self.state == SandboxState.READY and bool(self.endpoint)
