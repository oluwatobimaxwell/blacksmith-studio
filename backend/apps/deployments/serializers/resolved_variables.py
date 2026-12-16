"""An environment's variables with references, as its deploys would write them."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['ResolvedVariableSerializer', 'ResolvedVariablesSerializer']


class ResolvedVariableSerializer(serializers.Serializer):
    key = serializers.CharField()
    #: What its deploy writes; empty when it could not be resolved, or is hidden.
    value = serializers.CharField(allow_blank=True)
    #: Why it could not be resolved, in a sentence.
    problem = serializers.CharField(allow_blank=True)
    #: A secret, or one that uses a secret: what it resolves to is not shown.
    is_hidden = serializers.BooleanField()


class ResolvedVariablesSerializer(serializers.Serializer):
    #: Each with a reference; a feature environment's read `<branch>` where each branch's own goes.
    variables = ResolvedVariableSerializer(many=True)
