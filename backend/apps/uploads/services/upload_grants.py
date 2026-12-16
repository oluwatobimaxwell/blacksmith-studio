"""`UploadGrants` — allowing one file into the bucket, and signing its way there."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any
from uuid import uuid4

from django.utils import timezone
from django.utils.text import get_valid_filename

from apps.uploads.exceptions import UploadRefused
from apps.uploads.models import Upload
from apps.uploads.owners import owners
from apps.uploads.services.bucket import PUT_SECONDS, Bucket, media_type
from apps.uploads.services.upload_limits import UploadLimits

__all__ = ['GrantedUpload', 'UploadGrants']

#: How long a grant may go unattached before it is swept.
ABANDONED_AFTER = timedelta(hours=24)


@dataclass(frozen=True)
class GrantedUpload:
    upload: Upload
    put_url: str
    #: Sent with the PUT exactly as given: the signature covers them.
    headers: dict[str, str]
    expires_at: datetime


class UploadGrants:
    def __init__(self, bucket: Bucket | None = None) -> None:
        self._bucket = bucket or Bucket()

    def grant(
        self, *, user: Any, purpose: str, owner_id: str, name: str, content_type: str, size: int,
    ) -> GrantedUpload:
        content_type = media_type(content_type)
        if not self._bucket.configured():
            raise UploadRefused('Files cannot be uploaded here: no file storage is set up.')
        refusal = UploadLimits.for_purpose(purpose).refusal(name, content_type, size)
        if refusal:
            raise UploadRefused(refusal)
        project_id = owners.project_for(purpose, user, owner_id)

        now = timezone.now()
        upload_id = uuid4()
        upload = Upload.objects.create(
            id=upload_id, user=user, purpose=purpose, owner_id=str(owner_id),
            key=f'{purpose}/{project_id}/{upload_id}/{get_valid_filename(name) or "file"}',
            name=name, content_type=content_type, size=size, expires_at=now + ABANDONED_AFTER,
        )
        return GrantedUpload(
            upload=upload,
            put_url=self._bucket.put_url(upload.key, content_type=content_type, size=size),
            headers={'Content-Type': content_type},
            expires_at=now + timedelta(seconds=PUT_SECONDS),
        )
