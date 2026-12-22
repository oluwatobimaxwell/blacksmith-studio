"""Work sources — the things a sprint is made of."""

from __future__ import annotations

from django.db.models import QuerySet

from apps.sprints.models import Sprint, Task

from apps.search.services.search_hit import HitMeta, SearchHit
from apps.search.services.sources.base import SearchSource
from apps.search.services.sources.context import SearchContext


_TASK_TONE = {
    'done': 'success',
    'in_review': 'warning',
    'test': 'warning',
    'blocked': 'danger',
}


class TaskSource(SearchSource):
    requires_parent = True
    kind = 'task'
    model = Task
    project_path = 'sprint__project'
    lexical_fields = ('title', 'description')

    def scoped(self, ctx: SearchContext) -> QuerySet:
        return (
            Task.objects
            .filter(sprint__project=ctx.project)
            .select_related('sprint')
        )

    def to_hit(self, obj, ctx: SearchContext) -> SearchHit:
        return SearchHit(
            id=str(obj.pk),
            kind=self.kind,
            title=obj.title,
            snippet=obj.description or '',
            trail=self.project_trail(
                ctx.project,
                parent_id=str(obj.sprint_id),
                parent_label=obj.sprint.name,
            ),
            updated_at=self.stamp(obj.updated_at),
            meta=[HitMeta(
                label=obj.get_status_display(),
                tone=_TASK_TONE.get(obj.status, 'neutral'),
            )],
        )


class SprintSource(SearchSource):
    kind = 'sprint'
    model = Sprint
    lexical_fields = ('name', 'goal', 'brief')

    def scoped(self, ctx: SearchContext) -> QuerySet:
        return Sprint.objects.filter(
            project=ctx.project, archived_at__isnull=True,
        ).committed()

    def to_hit(self, obj, ctx: SearchContext) -> SearchHit:
        return SearchHit(
            id=str(obj.pk),
            kind=self.kind,
            title=obj.name,
            snippet=obj.goal or obj.brief or '',
            trail=self.project_trail(ctx.project),
            updated_at=self.stamp(obj.updated_at),
            meta=[HitMeta(label=obj.get_status_display())],
        )
