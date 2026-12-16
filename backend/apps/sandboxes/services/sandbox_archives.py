"""`SandboxArchives` — a suspended sandbox's work, moved to the bucket and back.

One copy at a time: the volume is deleted once the bucket holds the archive,
and the archive once the volume is back. The launcher moves the bytes, through
URLs signed here for one object each; nothing of an archive passes through
the backend. Each archive is sealed with a key of its own, kept on the row
sealed with the instance's.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from django.utils import timezone

from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services.archive_bucket import ArchiveBucket
from apps.sandboxes.services.archive_transfer import ArchiveTransfer
from apps.sandboxes.services.sandbox_service import SandboxService

if TYPE_CHECKING:
    from services.developer.container import ContainerEngine

logger = logging.getLogger(__name__)

__all__ = ['SandboxArchives']


class SandboxArchives:
    def __init__(self, *, engine: 'ContainerEngine | None' = None, bucket: ArchiveBucket | None = None) -> None:
        self._transfer = ArchiveTransfer(engine=engine, bucket=bucket)

    def available(self) -> bool:
        return self._transfer.available()

    def begin(self, record: Sandbox) -> None:
        """A suspended row `archiving`, its move queued, unless something
        took it meanwhile."""
        if not self._shift(record, SandboxState.SUSPENDED, SandboxState.ARCHIVING):
            return
        from apps.sandboxes.tasks import archive_sandbox

        archive_sandbox.delay(str(record.pk))

    def recover_stale(self, before) -> int:
        """Rows `archiving` since before `before`, whose worker went away:
        `suspended` again, their volume where it was."""
        stale = list(Sandbox.objects.filter(state=SandboxState.ARCHIVING, updated_at__lt=before))
        return sum(self._shift(record, SandboxState.ARCHIVING, SandboxState.SUSPENDED) for record in stale)

    def archive(self, record: Sandbox) -> bool:
        """Move an `archiving` row's volume to the bucket, then delete the
        volume. Whether it moved. Not moved, the row is `suspended` again and
        its volume where it was, unless something discarded it meanwhile."""
        key = self.object_key(record)
        try:
            sealed, _ = self._transfer.upload(str(record.pk), key)
        except Exception:
            logger.warning('sandbox: could not archive %s', record.container_name, exc_info=True)
            self._shift(record, SandboxState.ARCHIVING, SandboxState.SUSPENDED)
            return False
        now = timezone.now()
        moved = Sandbox.objects.filter(pk=record.pk, state=SandboxState.ARCHIVING).update(
            state=SandboxState.ARCHIVED, archived_at=now, updated_at=now, archive_secret=sealed,
        )
        if not moved:
            # Discarded while it moved: the archive is nobody's.
            self._transfer.delete(key)
            return False
        self._transfer.engine.remove_disk(str(record.pk))
        record.refresh_from_db()
        SandboxService.changed(record)
        return True

    def restore(self, record: Sandbox) -> None:
        """Bring an archived row's work back into a volume. Raises
        `ContainerError` when it could not, leaving no volume."""
        self._transfer.download(str(record.pk), self.object_key(record), record.archive_secret)

    def forget(self, record: Sandbox) -> None:
        """Delete its archive and the key to it: the box is back on a server,
        or gone. Never raises."""
        self._transfer.delete(self.object_key(record))
        record.archive_secret = ''
        record.archived_at = None
        record.save(update_fields=['archive_secret', 'archived_at', 'updated_at'])

    @staticmethod
    def object_key(record: Sandbox) -> str:
        return f'sandboxes/{record.pk}.tar.zst.sealed'

    @staticmethod
    def _shift(record: Sandbox, before: str, after: str) -> bool:
        """From `before` to `after`, only if it is still `before`: whether it
        moved. Those watching the row are told."""
        if not Sandbox.objects.filter(pk=record.pk, state=before).update(state=after, updated_at=timezone.now()):
            return False
        record.refresh_from_db()
        SandboxService.changed(record)
        return True
