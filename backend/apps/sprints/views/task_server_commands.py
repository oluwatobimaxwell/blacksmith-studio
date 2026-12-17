"""The commands a teammate asked to run on the project's server, in a ticket's or a chat's conversation.

`GET  …/<id>/server-commands/`                     its commands, newest first
`POST …/<id>/server-commands/<command_id>/allow/`  run it on the server
`POST …/<id>/server-commands/<command_id>/decline/`
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.deployments.errors import ServerCommandRefused
from apps.deployments.serializers import ServerCommandSerializer
from apps.deployments.services import ServerCommands
from apps.projects.access import ProjectAccess

from apps.sprints.services import TaskRunService
from apps.sprints.utils.subject_ids import project_of, runs_of

#: The newest a conversation lists: one waits at a time, and older ones are only read.
LISTED = 20
#: A command whose teammate stopped waiting for it.
NOBODY_WAITING = 'The teammate is no longer waiting for this command, so it was not run.'


class TaskServerCommandsMixin:
    """For `TaskViewSet` and `ProjectSessionViewSet`. Allowing or declining is for whoever manages the project's
    deployments, as its server and variables are."""

    @extend_schema(responses={200: ServerCommandSerializer(many=True)})
    @action(detail=True, methods=['get'], url_path='server-commands', pagination_class=None, filter_backends=[])
    def server_commands(self, request: Request, pk: str | None = None) -> Response:
        # Settled by the minute's sweep, which tells the chat; acting on one still settles first.
        chat = runs_of(self.get_object())
        return Response(ServerCommandSerializer(ServerCommands.of_chat(chat)[:LISTED], many=True).data)

    @extend_schema(request=None, responses={200: ServerCommandSerializer})
    @action(detail=True, methods=['post'], url_path=r'server-commands/(?P<command_id>[^/.]+)/allow')
    def allow_server_command(self, request: Request, pk: str | None = None, command_id: str | None = None) -> Response:
        subject, command = self._server_command(request, command_id)
        if TaskRunService.live_run_for(subject) is None:
            ServerCommands.expire(command)
            raise ValidationError({'detail': NOBODY_WAITING})
        return self._decided(lambda: ServerCommands().allow(command, request.user))

    @extend_schema(request=None, responses={200: ServerCommandSerializer})
    @action(detail=True, methods=['post'], url_path=r'server-commands/(?P<command_id>[^/.]+)/decline')
    def decline_server_command(self, request: Request, pk: str | None = None, command_id: str | None = None) -> Response:
        _, command = self._server_command(request, command_id)
        return self._decided(lambda: ServerCommands().decline(command, request.user))

    def _server_command(self, request: Request, command_id: str | None):
        subject = self.get_object()
        if not ProjectAccess.can_manage_project(request.user, project_of(subject)):
            raise PermissionDenied('Only someone who manages the project can run commands on its server.')
        chat = runs_of(subject)
        ServerCommands.settle(chat)
        command = ServerCommands.find(chat, command_id or '')
        if command is None:
            raise NotFound('No such command.')
        return subject, command

    @staticmethod
    def _decided(decide) -> Response:
        try:
            command = decide()
        except ServerCommandRefused as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(ServerCommandSerializer(command).data)
