from __future__ import annotations

from rest_framework import serializers

__all__ = ['DisciplineSettingsSerializer']


class DisciplineSettingsSerializer(serializers.Serializer):
    """A discipline in the workspace's Disciplines settings: built in or its own, whether it is hidden, and how many hold it."""

    key = serializers.CharField()
    label = serializers.CharField()
    description = serializers.CharField()
    #: The engineering focus the discipline counts as; '' for a discipline whose work is not the code.
    focus = serializers.CharField()
    writes_code = serializers.BooleanField()
    is_custom = serializers.BooleanField()
    is_hidden = serializers.BooleanField()
    #: The discipline somebody is given when theirs is deleted: it cannot be hidden.
    is_fallback = serializers.BooleanField()
    holders = serializers.IntegerField()
