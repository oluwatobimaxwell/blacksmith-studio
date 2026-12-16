from __future__ import annotations

from rest_framework import serializers

__all__ = ['StackOptionSerializer']


class StackOptionSerializer(serializers.Serializer):
    """One answer a reader can give, in both vocabularies.

    `value` is the CLI's own (`fullstack`, `express`), and is what
    comes back when they choose. The rest is for them to read, and
    `value` is also what names the mark drawn beside it.
    """

    value = serializers.CharField()
    label = serializers.CharField()
    stack = serializers.CharField(allow_blank=True)
    blurb = serializers.CharField(allow_blank=True)
