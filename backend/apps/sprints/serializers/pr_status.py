"""A ticket's pull request state and CI checks, over the wire."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['PrCheckSerializer', 'PrStatusSerializer', 'TaskPrStatusSerializer']


class PrCheckSerializer(serializers.Serializer):
    name = serializers.CharField()
    result = serializers.ChoiceField(choices=['passed', 'failed', 'running', 'skipped'])
    url = serializers.CharField(allow_blank=True)
    started_at = serializers.CharField(allow_null=True)
    completed_at = serializers.CharField(allow_null=True)


class PrStatusSerializer(serializers.Serializer):
    pr_number = serializers.IntegerField()
    status = serializers.ChoiceField(choices=['draft', 'open', 'merged', 'closed'])
    #: GitHub's word on merging: `clean`, `dirty`, `blocked`, `behind`, `unstable`, `draft`, `unknown`, or ''.
    mergeable_state = serializers.CharField(allow_blank=True)
    head_sha = serializers.CharField(allow_blank=True)
    #: The branch it merges into.
    base_ref = serializers.CharField(allow_blank=True)
    #: Null when the GitHub App may not read them yet.
    checks = PrCheckSerializer(many=True, allow_null=True)
    checked_at = serializers.CharField(allow_null=True)


class TaskPrStatusSerializer(serializers.Serializer):
    #: Null when the ticket has no pull request.
    pull_request = PrStatusSerializer(allow_null=True)
