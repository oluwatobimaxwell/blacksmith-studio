from rest_framework import serializers

__all__ = ['SandboxFreedSerializer']


class SandboxFreedSerializer(serializers.Serializer):
    """`freeing`: it is being put down now. `stopping`: the agent's turn in it is ending, pushing what it changed,
    and it is put down once it has."""

    outcome = serializers.ChoiceField(choices=['freeing', 'stopping'])
