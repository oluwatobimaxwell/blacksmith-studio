"""`PreviewShots` — the screenshots an agent took of a chat's work, read back for the chat to show."""

from __future__ import annotations

from typing import Any

__all__ = ['PreviewShots']


class PreviewShots:
    @staticmethod
    def of(session: Any, shot_id: str) -> Any | None:
        """The screenshot, when it was taken for this chat or one of its tickets and is still kept; None otherwise."""
        from django.core.exceptions import ValidationError

        from apps.uploads.enums import UploadPurpose
        from apps.uploads.models import Upload

        owners = [str(session.pk), *(str(each) for each in session.tickets.values_list('task_id', flat=True))]
        try:
            return Upload.objects.filter(pk=shot_id, purpose=UploadPurpose.PREVIEW_SHOT, owner_id__in=owners).first()
        except (ValueError, ValidationError):
            return None
