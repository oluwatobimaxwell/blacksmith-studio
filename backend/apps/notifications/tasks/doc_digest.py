"""`doc_digest_sweep` Celery task — the in-app receipt for project docs
left unread.

The email folded into `MORNING_DIGEST` (the handler is
`email_eligible = False`); this keeps the inbox entry, including for
users outside a digest-eligible org. The unread rule and the staleness
window come from `DocUnreadService` — this sweep only differs in shape,
resolving every member in one pass instead of N per-user reads.

Per-user rollup mirrored on `dm_unread_digest`: one DOC_DIGEST
receipt per (user, today). Re-running same-day is a no-op."""

from __future__ import annotations

import logging

from celery import shared_task
from django.utils import timezone

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.documents.helpers import serialise_for_digest
from apps.notifications.handlers.messaging.helpers import digest_subject_id
from apps.notifications.services import NotificationDispatcher
from apps.notifications.services.doc_unread_service import is_unread, stale_cutoff

logger = logging.getLogger(__name__)


@shared_task(
    name='notifications.doc_digest_sweep',
    ignore_result=True,
)
def doc_digest_sweep() -> dict[str, int]:
    from apps.projects.models import (
        ProjectDocument,
        ProjectDocumentReadReceipt,
        ProjectMembership,
    )

    today = digest_subject_id(timezone.now())
    cutoff = stale_cutoff()

    # Candidate docs: settled at least `_UNREAD_HOURS` ago so the
    # digest never re-pings on a doc that just landed. Unread is now
    # per-member (each member reads on their own), so we compute it
    # against `ProjectDocumentReadReceipt` below rather than the
    # legacy single-owner column.
    docs = list(
        ProjectDocument.objects
        .filter(updated_at__lte=cutoff)
        .select_related('project')
        .order_by('-updated_at')
    )
    docs_by_project: dict[str, list] = {}
    for doc in docs:
        if doc.project_id is None:
            continue
        docs_by_project.setdefault(doc.project_id, []).append(doc)

    if not docs_by_project:
        return {'users_notified': 0}

    memberships = (
        ProjectMembership.objects.active()
        .filter(project_id__in=docs_by_project.keys())
        .select_related('user')
    )
    read_at_by_pair = {
        (r['user_id'], r['document_id']): r['last_read_at']
        for r in ProjectDocumentReadReceipt.objects
        .filter(document__in=docs)
        .values('user_id', 'document_id', 'last_read_at')
    }

    # Bucket by member: a doc is unread for them when they have no
    # receipt or their receipt predates the doc's latest update.
    buckets: dict[int, tuple] = {}
    for membership in memberships:
        user = membership.user
        unread = [
            doc
            for doc in docs_by_project.get(membership.project_id, [])
            if is_unread(doc, read_at_by_pair.get((user.pk, doc.pk)))
        ]
        if not unread:
            continue
        existing = buckets.get(user.pk)
        merged = (existing[1] if existing else []) + unread
        buckets[user.pk] = (user, merged)

    sent = 0
    for _user_id, (user, member_docs) in buckets.items():
        rows = serialise_for_digest(member_docs)
        NotificationDispatcher().dispatch(
            user=user,
            event=NotificationEvent.DOC_DIGEST,
            subject_id=today,
            context={
                'date': today,
                'total_unread': len(rows),
                'rows': rows,
            },
        )
        sent += 1
    return {'users_notified': sent}
