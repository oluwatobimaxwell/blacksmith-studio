"""`UserPhotoService` — putting a photo on someone's account, or taking it off."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.uploads.enums import UploadPurpose
from apps.uploads.services.file_swap import FileSwap

if TYPE_CHECKING:
    from apps.users.models import CustomUser

__all__ = ['UserPhotoService']


class UserPhotoService:
    """One photo per person, shown wherever the app shows them. A new one
    replaces the old, whose file and upload go with it. Raises
    `UploadRefused` when the upload is not theirs, not a profile photo,
    or not the file that was granted."""

    def __init__(self, files: FileSwap | None = None) -> None:
        self._swap = files or FileSwap()

    def replace(self, user: 'CustomUser', upload_id: str | None) -> None:
        """`upload_id` is the photo now in the bucket; None takes it off."""
        self._swap.replace(
            user, 'photo', user=user, purpose=UploadPurpose.PROFILE_PHOTO, owner_id=str(user.pk), upload_id=upload_id,
        )
