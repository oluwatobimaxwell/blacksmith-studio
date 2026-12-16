"""`DocUnreadService` — per-user rows for project docs left unread.

Owns the unread rule ("no read receipt, or one older than the doc's
last update") and the staleness window. `doc_digest_sweep` keeps its own
set-based membership walk — one pass for the whole fleet beats N
per-user reads — but reads the rule from here, so the inbox row and the
digest section can't drift apart.
"""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from django.utils import timezone

# Docs unread for at least this many hours qualify for the digest, so
# it never re-pings on something that landed minutes ago.
UNREAD_HOURS: int = 24


def is_unread(document, last_read_at) -> bool:
    """The shared predicate: never read, or read before the doc's most
    recent update."""
    return last_read_at is None or last_read_at < document.updated_at


def stale_cutoff():
    """Docs settled before this are old enough to nag about."""
    return timezone.now() - timedelta(hours=UNREAD_HOURS)


class DocUnreadService:
    def rows_for(self, user, *, organization=None) -> list[dict[str, Any]]:
        """Docs on the user's active projects that they have not read
        since the doc's last update. Scoped to one org when given."""
        from apps.notifications.handlers.documents.helpers import serialise_for_digest

        return serialise_for_digest(
            self._unread_docs(user, organization=organization),
        )

    # ── internals ────────────────────────────────────────────────────

    @staticmethod
    def _unread_docs(user, *, organization=None) -> list:
        from apps.projects.models import (
            ProjectDocument,
            ProjectDocumentReadReceipt,
            ProjectMembership,
        )

        memberships = ProjectMembership.objects.active().filter(user=user)
        if organization is not None:
            memberships = memberships.filter(
                project__organization=organization,
            )
        project_ids = list(memberships.values_list('project_id', flat=True))
        if not project_ids:
            return []

        docs = list(
            ProjectDocument.objects
            .filter(project_id__in=project_ids, updated_at__lte=stale_cutoff())
            .select_related('project')
            .order_by('-updated_at')
        )
        if not docs:
            return []

        read_at = {
            row['document_id']: row['last_read_at']
            for row in ProjectDocumentReadReceipt.objects
            .filter(document__in=docs, user=user)
            .values('document_id', 'last_read_at')
        }
        return [doc for doc in docs if is_unread(doc, read_at.get(doc.pk))]
