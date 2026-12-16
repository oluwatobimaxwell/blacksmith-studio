"""`FindingTriage` — muting findings judged not a problem, and opening them again."""

from __future__ import annotations

from typing import Any

from apps.security.enums import FindingStatus
from apps.security.models import SecurityFinding
from apps.security.services.security_events import SecurityEvents

__all__ = ['FindingTriage']


class FindingTriage:
    """A muted finding is kept, so a later scan that sees it again leaves it muted rather than reporting it as new
    (`FindingMerge`); opened again, it is open until a scan no longer sees it."""

    @staticmethod
    def set_muted(project: Any, finding_ids: list, muted: bool, note: str = '') -> int:
        """Open findings muted, with why when given, or muted ones opened again, their note gone: how many changed."""
        before, after = (FindingStatus.OPEN, FindingStatus.MUTED) if muted else (FindingStatus.MUTED, FindingStatus.OPEN)
        changed = SecurityFinding.objects.filter(project=project, pk__in=finding_ids, status=before).update(
            status=after, muted_note=note.strip() if muted else '',
        )
        if changed:
            SecurityEvents.findings_changed(project.pk)
        return changed
