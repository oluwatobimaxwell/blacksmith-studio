"""`DocumentPayload` — a project doc as the agent reads it."""

from __future__ import annotations

from typing import Any

__all__ = ['DocumentPayload']


class DocumentPayload:
    @staticmethod
    def of(doc) -> dict[str, Any]:
        return {
            'id': str(doc.id),
            'kind': doc.kind,
            'kind_display': doc.get_kind_display(),
            'title': doc.title,
            'summary': doc.summary,
            'body': doc.body,
            'created_by_agent_slug': doc.created_by_agent_slug or None,
            'updated_at': doc.updated_at.isoformat() if doc.updated_at else None,
        }
