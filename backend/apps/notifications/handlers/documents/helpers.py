"""Lookups + summary helpers shared across document-domain handlers."""

from __future__ import annotations

from typing import Iterable


def fetch_document(document_id):
    if not document_id:
        return None
    from apps.projects.models import ProjectDocument  # cycle-safe

    return (
        ProjectDocument.objects
        .filter(pk=document_id)
        .select_related('project__organization', 'project__user')
        .first()
    )


def doc_kind_label(kind: str) -> str:
    """Human-readable label for a kind slug. Falls back to the slug
    title-cased if it isn't in `DocumentKind`."""
    try:
        from apps.projects.models.document import DocumentKind
        return DocumentKind(kind).label
    except Exception:
        return (kind or '').replace('_', ' ').title() or 'Doc'


def agent_display(agent_slug: str) -> str:
    if not agent_slug:
        return 'Your team'
    try:
        from apps.ai.utils.agent_identity import agent_display_label
        return agent_display_label(agent_slug)
    except Exception:
        return agent_slug.title()


def doc_summary_rows(*, document, agent_slug: str) -> list[dict]:
    rows: list[dict] = []
    if document is not None:
        rows.append({
            'label': 'Document',
            'value': document.title,
            'mono': False,
        })
        rows.append({
            'label': 'Kind',
            'value': doc_kind_label(document.kind),
            'mono': False,
        })
        try:
            project_name = document.project.name
        except Exception:
            project_name = ''
        if project_name:
            rows.append({
                'label': 'Project', 'value': project_name, 'mono': False,
            })
    if agent_slug:
        rows.append({
            'label': 'Drafted by',
            'value': agent_display(agent_slug),
            'mono': False,
        })
    return rows


def serialise_for_digest(documents: Iterable) -> list[dict]:
    """Turn a sequence of `ProjectDocument` rows into the rows the
    DOC_DIGEST template expects."""
    out: list[dict] = []
    for doc in documents:
        try:
            project_name = doc.project.name
        except Exception:
            project_name = ''
        slug = (doc.created_by_agent_slug or '').strip().lower()
        label = agent_display(slug)
        out.append({
            'document_id': str(doc.pk),
            'project_id': str(doc.project_id or ''),
            'project_name': project_name,
            'title': doc.title,
            'kind_label': doc_kind_label(doc.kind),
            'agent_slug': slug,
            'agent_label': label,
            # `_agent_list.html` partial reads these. The doc title
            # becomes the row label; meta line carries kind + project;
            # pill carries the kind for quick scan.
            'meta': (
                f'{doc.title} · {doc_kind_label(doc.kind)}'
                + (f' · {project_name}' if project_name else '')
            ),
        })
    return out
