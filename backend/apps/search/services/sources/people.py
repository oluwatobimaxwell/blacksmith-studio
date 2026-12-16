"""People sources — the humans on the project, and the agents beside them."""

from __future__ import annotations

from typing import Any

from django.db.models import Q, QuerySet

from apps.projects.models import ProjectMembership

from apps.search.services.search_hit import HitMeta, SearchHit
from apps.search.services.sources.base import TITLE_WEIGHT, SearchSource
from apps.search.services.sources.context import SearchContext


class MemberSource(SearchSource):
    """Lexical only — names are not prose.

    A person is found by their name or their email, and both are exact
    things. Putting them through an embedding would rank "Sam" near
    "Samir" for reasons no reader would accept.
    """

    kind = 'member'
    model = ProjectMembership
    lexical_fields = ('user__first_name', 'user__last_name', 'user__email')

    def scoped(self, ctx: SearchContext) -> QuerySet:
        return (
            ProjectMembership.objects
            .filter(project=ctx.project, removed_at__isnull=True)
            .select_related('user')
        )

    def to_hit(self, obj, ctx: SearchContext) -> SearchHit:
        from apps.users.serializers._utils import user_display_name

        return SearchHit(
            id=str(obj.user_id),
            kind=self.kind,
            title=user_display_name(obj.user),
            snippet=obj.contribution_summary or '',
            trail=self.project_trail(ctx.project, parent_label='Team'),
            updated_at=self.stamp(obj.updated_at),
            meta=[HitMeta(label=obj.specialization.replace('_', ' ').title())]
            if obj.specialization else [],
        )


class TeammateSource(SearchSource):
    """The AI teammates — a registry, not a table.

    `AGENTS` is an in-memory dict of classes, so there is nothing to
    query and nothing to embed. Eleven personas matched in Python is
    cheaper than the round trip either would cost, and it is the only
    source whose whole corpus fits in a loop.
    """

    kind = 'teammate'
    model = None
    project_path = None

    @property
    def supports_vectors(self) -> bool:
        return False

    def scoped(self, ctx: SearchContext) -> QuerySet:  # pragma: no cover
        raise NotImplementedError('The registry is not a queryset.')

    def lexical(
        self, ctx: SearchContext, terms: list[str],
    ) -> dict[Any, tuple[float, list[str]]]:
        scored: dict[Any, tuple[float, list[str]]] = {}
        for slug, persona in self._personas().items():
            haystack = f'{persona["name"]} {persona["role"]}'.lower()
            hits = [term for term in terms if term in haystack]
            if hits:
                scored[slug] = (TITLE_WEIGHT * len(hits), hits)
        return scored

    def semantic(self, ctx: SearchContext, k: int) -> dict[Any, float]:
        return {}

    def hydrate(self, ctx: SearchContext, pks) -> list[Any]:
        personas = self._personas()
        return [personas[slug] for slug in pks if slug in personas]

    def to_hit(self, obj, ctx: SearchContext) -> SearchHit:
        return SearchHit(
            id=obj['slug'],
            kind=self.kind,
            title=obj['name'],
            snippet=obj.get('bio', ''),
            trail=self.project_trail(ctx.project, parent_label='Team'),
            avatar_url=obj.get('avatar_url', '') or '',
            meta=[HitMeta(label=obj['role'])] if obj.get('role') else [],
        )

    @staticmethod
    def _personas() -> dict[str, dict]:
        from django.templatetags.static import static

        from apps.ai.agent_registry import agent_registry
        from apps.ai.utils.avatar import agent_avatar_path

        rows: dict[str, dict] = {}
        for slug, agent_cls in agent_registry.teammates.items():
            persona = getattr(agent_cls, 'persona', None)
            rows[slug] = {
                'slug': slug,
                'name': getattr(persona, 'name', slug) or slug,
                'role': getattr(persona, 'role', '') or '',
                'bio': getattr(persona, 'tagline', '') or '',
                'avatar_url': static(agent_avatar_path(slug)),
            }
        return rows
