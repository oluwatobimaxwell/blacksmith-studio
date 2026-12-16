"""A project a member is on, by id and name, and the discipline they hold there."""

from __future__ import annotations

from rest_framework import serializers


class MemberProjectRefSerializer(serializers.Serializer):
    id = serializers.CharField()
    name = serializers.CharField()
    discipline = serializers.CharField(allow_blank=True, help_text='The key of the discipline they hold there; blank when they hold none.')
