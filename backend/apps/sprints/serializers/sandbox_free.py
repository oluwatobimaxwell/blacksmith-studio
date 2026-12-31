from rest_framework import serializers

__all__ = ['SandboxFreeInputSerializer']


class SandboxFreeInputSerializer(serializers.Serializer):
    #: Stop the agent's turn running in it first. Without it, a sandbox an agent works in is not freed.
    stop_turn = serializers.BooleanField(default=False)
