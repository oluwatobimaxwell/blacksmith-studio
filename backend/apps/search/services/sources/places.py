"""The project itself — findable by name from inside itself."""

from __future__ import annotations

from django.db.models import QuerySet

from apps.projects.access import ProjectAccess
from apps.projects.models import Project

from apps.search.services.search_hit import HitMeta, SearchHit
from apps.search.services.sources.base import SearchSource
from apps.search.services.sources.context import SearchContext


class ProjectSource(SearchSource):
    kind = 'project'
    model = Project
    project_path = None
    lexical_fields = ('name', 'description')

    def scoped(self, ctx: SearchContext) -> QuerySet:
        # Through `ProjectAccess` even though there is exactly one row
        # in reach: the rule for "which projects may this person see"
        # lives in one place, and a source that filtered by pk would be
        # a second copy of it waiting to drift.
        return ProjectAccess.projects_for(ctx.user).filter(pk=ctx.project.pk)

    def to_hit(self, obj, ctx: SearchContext) -> SearchHit:
        return SearchHit(
            id=str(obj.pk),
            kind=self.kind,
            title=obj.name,
            snippet=obj.description or '',
            trail=self.project_trail(obj),
            updated_at=self.stamp(obj.updated_at),
            meta=[HitMeta(label=obj.get_status_display())],
        )
