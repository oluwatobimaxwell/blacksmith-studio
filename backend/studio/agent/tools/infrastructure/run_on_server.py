"""`run_on_server` — a shell command run on the project's linked server, once the developer allows it."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from studio.agent.tools.base import (
    Effect,
    Permissions,
    StudioContext,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.infrastructure.support import InfrastructureWaits, WaitingTool

__all__ = ['RunOnServerTool']


class RunOnServerTool(WaitingTool):
    name: ClassVar[str] = 'run_on_server'
    description: ClassVar[str] = (
        "Run a shell command on the project's linked server, once the developer allows it: they see the command and "
        'why, and allow or decline it. It waits for their answer and for the command to end, then gives its exit '
        'code and output. It runs with `sh` in the runner, which has Docker and Docker Compose, in the folder of '
        "staging's deployed code, with `COMPOSE_PROJECT_NAME` set to staging's Compose project, for at most 10 "
        "minutes: for example `docker compose ps`, `docker compose exec web python manage.py migrate` or `df -h`. "
        'When staging runs across several servers, the `server` tool says so: then give `service`, and the command '
        'runs inside one of its running containers instead, such as `python manage.py migrate` in `web`. '
        'To apply a change to the code or the variables, ask the developer to deploy staging again rather than '
        'running `docker compose up`, which would start the services without their variables. '
        'Ask for one command that does one thing, and say plainly what it changes. Read with `deployments`, '
        '`runtime_logs` and `server` first: those need no permission. Never put a secret value in a command.'
    )
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_ENVIRONMENT]

    class Arguments(ToolArguments):
        command: str = Field(description='The shell command, as it would be typed.')
        service: str = Field(
            default='', description='Only when staging runs across several servers: the Compose service to run it inside.',
        )
        why: str = Field(description='One or two plain sentences for the developer: what it does and why you need it.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.deployments.errors import ServerCommandRefused
        from apps.deployments.services import ServerCommands
        from apps.sprints.utils.subject_ids import runs_of

        try:
            command = ServerCommands().request(
                project=ctx.project, chat=runs_of(ctx.subject), user=ctx.user, command=args.command, service=args.service,
            )
        except ServerCommandRefused as exc:
            return ToolResult.said(str(exc), 409)
        return InfrastructureWaits.command(command.pk, 'Waiting for the developer to allow the command.')
