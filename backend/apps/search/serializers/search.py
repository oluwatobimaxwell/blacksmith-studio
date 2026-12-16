"""Response shape for `GET /api/search/`.

Declared rather than inferred so the generated client — and anyone
reading the schema — sees the contract the frontend is written
against, not whatever a dict happened to hold.
"""

from __future__ import annotations

from rest_framework import serializers


class HitTrailSerializer(serializers.Serializer):
    workspace_id = serializers.CharField(allow_blank=True)
    workspace_name = serializers.CharField(allow_blank=True)
    project_id = serializers.CharField(allow_blank=True)
    project_name = serializers.CharField(allow_blank=True)
    parent_id = serializers.CharField(
        allow_blank=True,
        help_text='Id of the nearest container — the sprint a task is in, '
                  'the channel a message is in, the track a topic is in. '
                  'What the client needs to build a link.',
    )
    parent_label = serializers.CharField(allow_blank=True)


class HitMetaSerializer(serializers.Serializer):
    label = serializers.CharField()
    tone = serializers.ChoiceField(
        choices=['neutral', 'success', 'warning', 'danger'],
    )


def _kind_help_text() -> str:
    """Every kind the registry actually serves.

    Derived rather than retyped: the previous hand-written list went
    stale the first time a kind was added, and a schema that lies about
    its own enum is worse than one that says nothing — the generated
    client publishes it as documentation.
    """
    from apps.search.services.sources import SearchSources

    return ' | '.join(source.kind for source in SearchSources.all())


class SearchHitSerializer(serializers.Serializer):
    id = serializers.CharField()
    kind = serializers.CharField(help_text=_kind_help_text())
    title = serializers.CharField()
    snippet = serializers.CharField(allow_blank=True)
    trail = HitTrailSerializer()
    updated_at = serializers.CharField(allow_blank=True)
    avatar_url = serializers.CharField(allow_blank=True)
    meta = HitMetaSerializer(many=True)
    match = serializers.ChoiceField(
        choices=['lexical', 'semantic', 'both'],
        help_text='Which leg earned the row its place. A `semantic` hit '
                  'contains none of the words typed — the client marks it '
                  'so the result does not read as a mistake.',
    )
    score = serializers.FloatField()
    matched_terms = serializers.ListField(
        child=serializers.CharField(),
        help_text='The terms actually matched. Empty on a pure semantic hit, '
                  'which is why highlighting must read this rather than '
                  'splitting the query.',
    )


class SearchFacetSerializer(serializers.Serializer):
    key = serializers.CharField()
    label = serializers.CharField()
    count = serializers.IntegerField()


class SearchFacetsSerializer(serializers.Serializer):
    families = SearchFacetSerializer(many=True)
    kinds = SearchFacetSerializer(many=True)


class SearchResponseSerializer(serializers.Serializer):
    hits = SearchHitSerializer(many=True)
    total = serializers.IntegerField(
        help_text='Total before `limit`, after every filter.',
    )
    facets = SearchFacetsSerializer(
        help_text='Counted before the family/kind filter, so a chosen '
                  'family does not zero its siblings.',
    )
    strategy = serializers.ChoiceField(choices=['lexical', 'semantic', 'hybrid'])
    took_ms = serializers.IntegerField()
