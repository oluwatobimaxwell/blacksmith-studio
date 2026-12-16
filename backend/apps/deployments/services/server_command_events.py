"""`ServerCommandEvents`: a server command as its card shows it, sent to its chat after it was asked for, answered or
ended."""

from __future__ import annotations

from apps.realtime_v2.bus import RealtimeBus
from apps.sprints.utils.subject_ids import live_ids

from apps.deployments.models import ServerCommand
from apps.deployments.serializers.server_command import ServerCommandSerializer

__all__ = ['ServerCommandEvents']


class ServerCommandEvents:
    @classmethod
    def changed(cls, ids) -> None:
        for command in ServerCommand.objects.filter(pk__in=ids):
            cls.publish(command)

    @staticmethod
    def publish(command: ServerCommand) -> None:
        RealtimeBus.server_command.publish(
            command.project_id, 'changed', **live_ids(command), command=ServerCommandSerializer(command).data,
        )
