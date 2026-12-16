"""What users takes uploads for: a person's photo and the CV on their profile."""

from __future__ import annotations

from apps.uploads.enums import UploadPurpose
from apps.uploads.owners import only_themselves, owners

__all__ = ['register']


def register() -> None:
    owners.register(UploadPurpose.PROFILE_PHOTO, only_themselves)
    owners.register(UploadPurpose.PROFILE_CV, only_themselves)
