"""`UploadAttach` — taking uploaded files into a record, once each is checked."""

from __future__ import annotations

from typing import Any, Sequence

from django.db import transaction

from apps.uploads.enums import UploadState
from apps.uploads.exceptions import UploadRefused
from apps.uploads.models import Upload
from apps.uploads.services.bucket import Bucket
from apps.uploads.services.upload_limits import UploadLimits

__all__ = ['UploadAttach']


class UploadAttach:
    """What the browser says it uploaded is not trusted: each grant must be
    this person's, for this record, not attached before, and the object in
    the bucket must be the size and type that was granted."""

    def __init__(self, bucket: Bucket | None = None) -> None:
        self._bucket = bucket or Bucket()

    def take(self, *, user: Any, purpose: str, owner_id: str, upload_ids: Sequence[str]) -> list[Upload]:
        """The uploads, now attached, in the order given. Nothing is attached
        when any one of them is refused."""
        if not upload_ids:
            return []
        with transaction.atomic():
            taken = self._found(user, purpose, owner_id, upload_ids, Upload.objects.select_for_update())
            Upload.objects.filter(pk__in=[upload.pk for upload in taken]).update(state=UploadState.ATTACHED)
        for upload in taken:
            upload.state = UploadState.ATTACHED
        return taken

    def check(self, *, user: Any, purpose: str, owner_id: str, upload_ids: Sequence[str]) -> list[Upload]:
        """The uploads, checked as `take` checks them but left unattached, to read before deciding to keep them: one
        never taken is swept away."""
        return self._found(user, purpose, owner_id, upload_ids, Upload.objects.all())

    def _found(self, user: Any, purpose: str, owner_id: str, upload_ids: Sequence[str], uploads) -> list[Upload]:
        limit = UploadLimits.for_purpose(purpose)
        if len(upload_ids) > limit.per_request:
            raise UploadRefused(f'Attach at most {limit.per_request} files at once.')
        found = {str(upload.pk): upload for upload in uploads.filter(pk__in=list(upload_ids))}
        return [self._checked(found.get(str(upload_id)), user, purpose, str(owner_id)) for upload_id in upload_ids]

    def _checked(self, upload: Upload | None, user: Any, purpose: str, owner_id: str) -> Upload:
        if upload is None or upload.user_id != user.pk or upload.purpose != purpose or upload.owner_id != owner_id:
            raise UploadRefused('One of the files was not uploaded for this.')
        if upload.state == UploadState.ATTACHED:
            raise UploadRefused(f'{upload.name} is already attached.')
        stored = self._bucket.head(upload.key)
        if stored is None:
            raise UploadRefused(f'{upload.name} did not finish uploading. Try it again.')
        if stored.size != upload.size or stored.content_type != upload.content_type:
            raise UploadRefused(f'{upload.name} is not the file that was started.')
        return upload
