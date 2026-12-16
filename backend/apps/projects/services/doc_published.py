"""`DocPublished` — telling the project's members a doc was published."""

from __future__ import annotations

from apps.projects.models import ProjectDocument

__all__ = ['DocPublished']


class DocPublished:
    @staticmethod
    def notify(doc: ProjectDocument) -> None:
        """Deduped on the doc's id, so its first publish tells them and later edits do not: the daily digest covers
        the churn."""
        try:
            from apps.notifications.enums import NotificationEvent
            from apps.notifications.services import NotificationService
        except ImportError:
            return
        if doc.project is None:
            return
        NotificationService().notify_project_members(
            project=doc.project,
            event=NotificationEvent.DOC_PUBLISHED,
            context={
                'document_id': doc.pk,
                'project_id': doc.project_id,
                'kind': doc.kind,
                'title': doc.title,
                'created_by_agent_slug': doc.created_by_agent_slug,
            },
        )
