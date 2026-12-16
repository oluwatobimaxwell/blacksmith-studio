"""Wire shape for the repository's import graph."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['CodebaseGraphSerializer']


class _GraphNodeSerializer(serializers.Serializer):
    #: The same spelling `codebase/file` takes, so a click can open it.
    path = serializers.CharField()
    #: Top-level folder, blank at the root. What a colour is keyed on.
    group = serializers.CharField(allow_blank=True)
    language = serializers.CharField()
    #: How many files here import this one. The number that answers
    #: "where should I start reading".
    imported_by = serializers.IntegerField(min_value=0)
    imports = serializers.IntegerField(min_value=0)


class _GraphEdgeSerializer(serializers.Serializer):
    source = serializers.CharField()
    target = serializers.CharField()


class CodebaseGraphSerializer(serializers.Serializer):
    #: `building` when there is nothing yet, `stale` when the checkout
    #: has moved past the graph and a fresh one is on its way, `ready`
    #: otherwise. A `stale` answer still carries its nodes: the picture
    #: of an older commit, labelled, beats an empty pane that reads as a
    #: repository with no files in it.
    status = serializers.ChoiceField(choices=['building', 'ready', 'stale'])
    nodes = _GraphNodeSerializer(many=True)
    edges = _GraphEdgeSerializer(many=True)
    files_scanned = serializers.IntegerField(min_value=0)
    #: The repository was larger than we will draw. Said out loud for
    #: the same reason the directory listing says it.
    truncated = serializers.BooleanField()
    #: Imports that pointed outside the repository or that the resolver
    #: could not follow. Shown rather than hidden, because a graph that
    #: implied it had found everything would be lying.
    unresolved = serializers.IntegerField(min_value=0)
    built_at = serializers.CharField(allow_blank=True)
    #: The commit this was walked from, so the page can name what it
    #: is showing rather than implying it is current.
    revision = serializers.CharField(allow_blank=True)
