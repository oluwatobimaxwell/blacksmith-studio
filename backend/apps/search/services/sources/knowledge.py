"""Knowledge sources — what the team has written down."""

from __future__ import annotations

from django.db.models import QuerySet

from apps.projects.models import ProjectDocument, ProjectNote

from apps.search.services.search_hit import HitMeta, SearchHit
from apps.search.services.sources.base import SearchSource
from apps.search.services.sources.context import SearchContext


class DocumentSource(SearchSource):
    kind = 'doc'
    model = ProjectDocument
    lexical_fields = ('title', 'summary', 'body')

    def scoped(self, ctx: SearchContext) -> QuerySet:
        return ProjectDocument.objects.filter(project=ctx.project)

    def to_hit(self, obj, ctx: SearchContext) -> SearchHit:
        return SearchHit(
            id=str(obj.pk),
            kind=self.kind,
            title=obj.title,
            snippet=obj.summary or obj.body or '',
            trail=self.project_trail(ctx.project, parent_label='Docs'),
            updated_at=self.stamp(obj.updated_at),
            meta=[HitMeta(label=obj.get_kind_display())],
        )


class NoteSource(SearchSource):
    kind = 'note'
    model = ProjectNote
    lexical_fields = ('body',)

    def scoped(self, ctx: SearchContext) -> QuerySet:
        return ProjectNote.objects.filter(project=ctx.project)

    def to_hit(self, obj, ctx: SearchContext) -> SearchHit:
        body = (obj.body or '').strip()
        return SearchHit(
            id=str(obj.pk),
            kind=self.kind,
            # A note has no title, so the first line becomes one. It is
            # what the writer led with, which is the closest thing to a
            # title they gave it.
            title=first_line(body),
            snippet=body,
            trail=self.project_trail(ctx.project, parent_label='Notes'),
            updated_at=self.stamp(obj.updated_at),
        )


def first_line(body: str, limit: int = 90) -> str:
    line = next((l.strip() for l in body.splitlines() if l.strip()), '')
    return line if len(line) <= limit else f'{line[:limit].rstrip()}…'
