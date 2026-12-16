from __future__ import annotations

from rest_framework import serializers

from apps.deployments.enums import ServerCommandState
from apps.deployments.models import ServerCommand

__all__ = ['ServerCommandSerializer']

#: The end of a finished command's output, as its card shows it. Each change of a command is sent to its chat, so a
#: whole output is never in it.
OUTPUT_LINES = 200
FINISHED = (ServerCommandState.SUCCEEDED, ServerCommandState.FAILED)


class ServerCommandSerializer(serializers.ModelSerializer):
    output = serializers.SerializerMethodField()

    class Meta:
        model = ServerCommand
        fields = ['id', 'command', 'state', 'output', 'exit_code', 'error']
        read_only_fields = fields

    def get_output(self, command: ServerCommand) -> str:
        if command.state not in FINISHED:
            return ''
        return '\n'.join(command.output.splitlines()[-OUTPUT_LINES:])
