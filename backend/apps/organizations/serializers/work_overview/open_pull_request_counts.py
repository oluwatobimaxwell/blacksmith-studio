"""A project's open pull requests, counted by how their review stands."""

from __future__ import annotations

from rest_framework import serializers


class OpenPullRequestCountsSerializer(serializers.Serializer):
    approved = serializers.IntegerField()
    changes = serializers.IntegerField()
    review = serializers.IntegerField()
    draft = serializers.IntegerField()
