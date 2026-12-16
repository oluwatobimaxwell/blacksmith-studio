from rest_framework import serializers

__all__ = ['SandboxRebuildSerializer']


class SandboxRebuildSerializer(serializers.Serializer):
    """`ending`: the session is ending, pushing what it changed, and a fresh sandbox starts once it has. `starting`: a
    fresh sandbox is starting now. Either way the next message runs on it."""

    outcome = serializers.ChoiceField(choices=['ending', 'starting'])
