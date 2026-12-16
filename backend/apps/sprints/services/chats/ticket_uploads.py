"""`TicketUploads` — files already in the bucket, taken into one of a ticket's records."""

from __future__ import annotations

from typing import Any, Sequence

from apps.sprints.services.exceptions import TaskMutationError

__all__ = ['TicketUploads']


class TicketUploads:
    @staticmethod
    def take(*, user: Any, purpose: str, owner_id: str, upload_ids: Sequence[Any]) -> list:
        """The uploads, checked and attached, or the reason as a `TaskMutationError`."""
        from apps.uploads.exceptions import UploadRefused
        from apps.uploads.services import UploadAttach

        try:
            return UploadAttach().take(
                user=user, purpose=purpose, owner_id=str(owner_id), upload_ids=[str(each) for each in upload_ids],
            )
        except UploadRefused as exc:
            raise TaskMutationError(str(exc)) from exc
