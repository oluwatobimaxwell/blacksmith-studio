"""`AgentDocuments` — a teammate reading and writing a project's docs, in words, as the people on the project do on
its Docs page."""

from __future__ import annotations

from typing import Any

from django.db import transaction

from utils.uuid_text import UuidText

from apps.projects.artifacts import ArtifactFiles, ArtifactRefused, ArtifactTypes, ArtifactWriter
from apps.projects.models import DocumentFormat, DocumentKind, ProjectDocument
from apps.projects.models.document import MULTI_INSTANCE_KINDS
from apps.projects.services.doc_published import DocPublished

__all__ = ['AgentDocuments']

#: The most of a summary a doc keeps, as its list card shows it.
SUMMARY_LENGTH = 280


class AgentDocuments:
    def __init__(self, project: Any, agent_slug: str, session: Any = None, user: Any = None) -> None:
        self._project = project
        self._agent_slug = agent_slug
        #: The studio chat writing, which each doc it writes or changes is kept against.
        self._session = session
        #: Who the agent works for: a file it uploaded from its sandbox is theirs, and taken only for them.
        self._writer = ArtifactWriter(user=user, project=project, is_server=True)

    def listing(self) -> str:
        """Each doc by its id, kind, title and summary, newest change first."""
        docs = list(self._project.documents.order_by('-updated_at'))
        if not docs:
            return 'The project has no docs yet.'
        lines = [
            f'- {doc.pk} · {DocumentKind(doc.kind).label} · {doc.title}'
            + (f': {doc.summary}' if doc.summary else '')
            + self._format_note(doc)
            for doc in docs
        ]
        return "The project's docs, newest change first:\n" + '\n'.join(lines)

    def read(self, document_id: str) -> tuple[str, int]:
        doc = self._find(document_id)
        if doc is None:
            return 'No doc of this project has that id. Call `documents` for their ids.', 404
        if doc.format == DocumentFormat.FILE and not doc.body:
            return f'{doc.title} is an uploaded file ({doc.original_name}); its text cannot be read here.', 409
        heading = f'# {doc.title}\n\nKind: {DocumentKind(doc.kind).label}\nSummary: {doc.summary or "none"}\n\n'
        return f'{heading}{ArtifactTypes.of(doc.format).for_agent(doc)}', 200

    def seen(self, document_id: str) -> tuple[str, bytes | None, int]:
        """A whiteboard's reading and its picture, for the agent to check what it drew."""
        doc = self._find(document_id)
        if doc is None:
            return 'No doc of this project has that id. Call `documents` for their ids.', None, 404
        if doc.format != DocumentFormat.WHITEBOARD:
            return f'{doc.title} is not a whiteboard: read it with `read_document`.', None, 409
        kind = ArtifactTypes.of(doc.format)
        picture = kind.picture(doc)
        if picture is None:
            return (
                f'{kind.for_agent(doc)}\n\nIts picture cannot be drawn just now; check it from this reading.',
                None,
                200,
            )
        return f'# {doc.title}\n\n{kind.for_agent(doc)}', picture, 200

    def add(
        self,
        *,
        title: str,
        summary: str = '',
        kind: str = '',
        format: str = DocumentFormat.DOC,
        body: str | None = None,
        content: dict[str, Any] | None = None,
    ) -> tuple[str, int]:
        """A new artifact of `format`: `other` unless a kind the project has no doc of yet is named. Its type takes the
        body or content, as people's saves do."""
        title, summary = title.strip(), summary.strip()[:SUMMARY_LENGTH]
        if not title or (content is None and not (body or '').strip()):
            return f'A {DocumentFormat(format).label.lower()} needs a title and something in it.', 400
        kind = kind or DocumentKind.OTHER
        if kind not in DocumentKind.values:
            return f'kind is one of {", ".join(DocumentKind.values)}.', 400
        taken = kind not in MULTI_INSTANCE_KINDS and self._project.documents.filter(kind=kind).first()
        if taken:
            return (
                f'The project has a {DocumentKind(kind).label} doc already ({taken.pk}): change that one by its id.'
            ), 409
        try:
            ArtifactTypes.check_new(format, self._project)
            written = ArtifactTypes.of(format).write(content=content, body=body, current=None, writer=self._writer)
        except ArtifactRefused as exc:
            return str(exc), 400
        with transaction.atomic():
            doc = ProjectDocument.objects.create(
                project=self._project,
                kind=kind,
                format=format,
                title=title,
                summary=summary,
                created_by_agent_slug=self._agent_slug,
                **written.fields(),
            )
            self._written(doc)
        DocPublished.notify(doc)
        return f'Added {doc.title} ({doc.pk}) to Docs.', 201

    def update(
        self,
        document_id: str,
        *,
        title: str | None = None,
        summary: str | None = None,
        body: str | None = None,
        content: dict[str, Any] | None = None,
    ) -> tuple[str, int]:
        """The parts given, in place of what the artifact had; the others kept. Its type takes a body or content."""
        if title is None and summary is None and body is None and content is None:
            return 'Give the title, the summary or the content to change.', 400
        if (title is not None and not title.strip()) or (body is not None and not body.strip()):
            return 'A title and a body keep words in them: give them with words in.', 400
        doc = self._find(document_id)
        if doc is None:
            return 'No doc of this project has that id. Call `documents` for their ids.', 404
        changed = {'title': title and title.strip(), 'summary': summary and summary.strip()[:SUMMARY_LENGTH]}
        if body is not None or content is not None:
            kind = ArtifactTypes.of(doc.format)
            if not kind.is_written:
                return f'{doc.title} is {self._format_note(doc).strip(" ()")}: it cannot be written here.', 409
            try:
                written = kind.write(content=content, body=body, current=doc, writer=self._writer)
            except ArtifactRefused as exc:
                return str(exc), 400
            changed |= written.fields()
        changed = {field: value for field, value in changed.items() if value is not None}
        old_file = doc.file.name
        for field, value in changed.items():
            setattr(doc, field, value)
        with transaction.atomic():
            doc.save(update_fields=[*changed, 'updated_at'])
            self._written(doc)
            ArtifactFiles().discard_replaced(old_file, doc.file.name)
        return f'Saved {doc.title} ({doc.pk}).', 200

    @staticmethod
    def _format_note(doc: ProjectDocument) -> str:
        """What a doc is, when it is not written words: ' (an uploaded file)', ' (a sheet)'."""
        if doc.format == DocumentFormat.DOC:
            return ''
        if doc.format == DocumentFormat.FILE:
            return ' (an uploaded file)'
        return f' (a {DocumentFormat(doc.format).label.lower()})'

    def _written(self, doc: ProjectDocument) -> None:
        # In the transaction that saves it, so the lists told of the save read it as this chat's already.
        if self._session is not None:
            doc.sessions.add(self._session)

    def _find(self, document_id: str) -> ProjectDocument | None:
        if not UuidText.is_valid(document_id):
            return None
        return self._project.documents.filter(pk=document_id).first()
