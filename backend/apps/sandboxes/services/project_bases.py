"""`ProjectBases` — a project's ready box, built daily at most and started from.

A ticket's fresh box restores the project's base into its volume, fetches, and
stands on the default branch as it is now: its toolchains and dependencies are
already installed. The base is built in a box kept for nobody, from the last
base when there is one, and replaced in the bucket when the default branch
moved. One per project; a project nobody started a box for in a month loses it.
"""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import TYPE_CHECKING, Callable

from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from apps.sandboxes.enums import OperationKind
from apps.sandboxes.models import ProjectBase, Sandbox
from apps.sandboxes.services.archive_bucket import ArchiveBucket
from apps.sandboxes.services.archive_transfer import ArchiveTransfer
from apps.sandboxes.services.sandbox_service import SandboxService

if TYPE_CHECKING:
    from apps.projects.models import Project
    from services.developer.container import ContainerEngine

logger = logging.getLogger(__name__)

__all__ = ['ProjectBases']

#: How often a project's base is checked against its default branch.
CHECK_SECONDS = 24 * 3600

#: How long a base is kept with no fresh box started for its project.
UNUSED_SECONDS = 30 * 24 * 3600


class ProjectBases:
    def __init__(
        self, *, engine: 'ContainerEngine | None' = None, service: SandboxService | None = None,
        bucket: ArchiveBucket | None = None,
    ) -> None:
        self._transfer = ArchiveTransfer(engine=engine, bucket=bucket)
        self._service = service or SandboxService()

    # ── starting from one ──────────────────────────────────────────

    def restore(self, record: Sandbox, on_progress: Callable[[str], None] | None = None) -> ProjectBase | None:
        """The project's base, in this fresh row's volume, or None: none
        built, no bucket, or the download failed, and the box clones."""
        if not self._transfer.available():
            return None
        base = ProjectBase.objects.filter(project_id=record.project_id).first()
        if base is None or not base.is_usable:
            return None
        (on_progress or (lambda _line: None))('Copying in a ready copy of the project')
        try:
            self._transfer.download(str(record.pk), base.object_key, base.archive_secret)
        except Exception:
            logger.warning('sandbox: could not restore the base of %s', record.project_id, exc_info=True)
            return None
        return base

    def ask(self, project_id: object) -> bool:
        """Queue a build of the project's base, unless one was asked for in the
        last day. Whether it queued."""
        if not self._transfer.available():
            return False
        now = timezone.now()
        ProjectBase.objects.get_or_create(project_id=project_id)
        # One update that only matches a base not asked for today: of two
        # starts at once, one queues the build.
        if not ProjectBase.objects.filter(project_id=project_id).filter(
            Q(checked_at__isnull=True) | Q(checked_at__lt=now - timedelta(seconds=CHECK_SECONDS)),
        ).update(checked_at=now, updated_at=now):
            return False
        from apps.sandboxes.tasks import build_project_base

        transaction.on_commit(lambda: build_project_base.delay(str(project_id)))
        return True

    # ── building one ───────────────────────────────────────────────

    def build(self, project: 'Project') -> bool:
        """Build `project`'s base and put it in the bucket, replacing the last.
        Whether a new one went in: not when the default branch has not moved,
        and not when the build failed, which leaves the last one in place."""
        if self._up_to_date(project):
            return False
        # Leased like any operation, so no pass of the reconciler takes it
        # for idle while it installs; released at the end, which removes it.
        operation, box = self._service.acquire(subject=project, kind=OperationKind.BASE)
        try:
            branch, sha = box.default_branch(), box.head_sha()
            base, _ = ProjectBase.objects.get_or_create(project=project)
            if base.is_usable and base.sha == sha:
                return False
            box.install_dependencies()
            self._service.suspend(operation.sandbox)
            sealed, size = self._transfer.upload(str(operation.sandbox_id), ProjectBase.key_for(project.pk, sha))
        except Exception:
            logger.warning('sandbox: could not build the base of %s', project.pk, exc_info=True)
            return False
        finally:
            self._service.release(operation)
        self._replace(base, branch=branch, sha=sha, sealed=sealed, size=size)
        return True

    @staticmethod
    def _up_to_date(project: 'Project') -> bool:
        """Whether the base stands at the default branch's head, asked of
        GitHub, so a project whose branch has not moved starts no box. Not
        known when GitHub cannot be asked: the box finds out."""
        from apps.previews.services.errors import SourceUnavailable
        from apps.previews.services.source import PreviewSource

        base = ProjectBase.objects.filter(project=project).first()
        if base is None or not base.is_usable:
            return False
        try:
            head = PreviewSource(project).head()
        except SourceUnavailable:
            return False
        return (head.branch, head.sha) == (base.branch, base.sha)

    def _replace(self, base: ProjectBase, *, branch: str, sha: str, sealed: str, size: int) -> None:
        old = base.object_key if base.is_usable else ''
        base.branch, base.sha, base.archive_secret, base.bytes = branch, sha, sealed, size
        base.built_at = timezone.now()
        base.save(update_fields=['branch', 'sha', 'archive_secret', 'bytes', 'built_at', 'updated_at'])
        if old and old != base.object_key:
            self._transfer.delete(old)

    # ── keeping them ───────────────────────────────────────────────

    def expire(self) -> int:
        """Bases of projects nobody started a fresh box for in a month: gone."""
        cutoff = timezone.now() - timedelta(seconds=UNUSED_SECONDS)
        expired = list(ProjectBase.objects.filter(checked_at__lt=cutoff))
        for base in expired:
            if base.is_usable:
                self._transfer.delete(base.object_key)
            base.delete()
        return len(expired)
