"""`UserCvService` — putting a CV on someone's profile, or taking it off."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.uploads.enums import UploadPurpose
from apps.uploads.services.file_swap import FileSwap

from apps.users.signals import profile_cv_changed

if TYPE_CHECKING:
    from apps.users.models import CustomUser

__all__ = ['UserCvService']


class UserCvService:
    """One CV per person, kept until they replace it, take it off or erase their account. A new one replaces the
    old, whose file, upload and read words go with it, and `profile_cv_changed` is sent. Raises `UploadRefused` when the upload is not theirs, not a
    profile CV, or not the file that was granted."""

    def __init__(self, files: FileSwap | None = None) -> None:
        self._swap = files or FileSwap()

    def replace(self, user: 'CustomUser', upload_id: str | None) -> None:
        """`upload_id` is the CV now in the bucket; None takes it off."""
        self._swap.replace(
            user, 'cv', user=user, purpose=UploadPurpose.PROFILE_CV, owner_id=str(user.pk), upload_id=upload_id,
        )
        user.cv_text = ''
        user.save(update_fields=['cv_text'])
        profile_cv_changed.send(sender=type(user), user=user)
