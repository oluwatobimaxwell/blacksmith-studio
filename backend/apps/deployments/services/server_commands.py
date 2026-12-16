"""`ServerCommands` — a command a teammate asks to run on the project's server: kept waiting until its person allows
it, then run there by the runner, which says what it printed and how it ended."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from django.db.models import Value
from django.db.models.functions import Concat
from django.utils import timezone

from apps.machines.enums import DeployMode, MachineState
from apps.machines.services import AgentChannel, AgentVersion, Infrastructures
from utils.uuid_text import UuidText

from apps.deployments.enums import EnvironmentKind, ServerCommandState
from apps.deployments.errors import ServerCommandRefused
from apps.deployments.models import ServerCommand
from apps.deployments.services.deploy_setups import DeploySetups
from apps.deployments.services.deploy_targets import DeployTargets
from apps.deployments.services.deployment_containers import DeploymentContainers
from apps.deployments.services.deployments import Deployments
from apps.deployments.services.environment_variables import EnvironmentVariables
from apps.deployments.services.environments import Environments
from apps.deployments.services.server_command_events import ServerCommandEvents

__all__ = ['ServerCommands']

#: How long a command waits for its person; past it, it is never run.
ANSWER_WITHIN = timedelta(minutes=10)
#: How long the runner lets it run before stopping it.
RUN_SECONDS = 600
#: Past its run time and this, a command the runner never said the end of has failed.
LOST_AFTER = timedelta(seconds=RUN_SECONDS + 120)
LONGEST_COMMAND = 4000

#: Still to be answered or to finish.
OPEN = (ServerCommandState.WAITING, ServerCommandState.RUNNING)


class ServerCommands:
    def request(self, *, project: Any, chat: dict[str, Any], user: Any, command: str, service: str = '') -> ServerCommand:
        """Waiting for the person to allow it. `chat` is `{'task': …}` or `{'session': …}`: a command it asked for
        before, still waiting, is not run, as the teammate has moved on from it. On staging across several servers it
        runs inside a container of `service`, which it then has to name."""
        command = command.strip()
        if not command:
            raise ServerCommandRefused('Give the command to run.')
        if len(command) > LONGEST_COMMAND:
            raise ServerCommandRefused(f'The command is longer than {LONGEST_COMMAND} characters. Run it in parts.')
        machine, service = self._usable_machine(project, service.strip())
        self._move(ServerCommand.objects.filter(**chat), ServerCommandState.WAITING, state=ServerCommandState.EXPIRED)
        asked = ServerCommand.objects.create(
            project=project, machine=machine, command=command, service=service, requested_by=user, **chat,
        )
        ServerCommandEvents.publish(asked)
        return asked

    def allow(self, command: ServerCommand, user: Any) -> ServerCommand:
        """Sent to the server's runner beside staging's code, or to the runner of the server one of its service's
        containers runs on, with the secret values its output must not show."""
        self._decide(command, user, ServerCommandState.RUNNING)
        machine, container = command.machine, None
        if command.service:
            located = self._container(command.project, command.service)
            if located is None:
                return self._failed(command, f'No container of {command.service} is running, so the command did not run.')
            machine, container = located
            if not AgentVersion.runs_commands_in_services(machine):
                return self._failed(
                    command, f'The runner on {machine.name} is too old to run commands inside a service. Ask the developer to update it.',
                )
            ServerCommand.objects.filter(pk=command.pk).update(machine=machine)
        if machine is None or machine.state != MachineState.ONLINE:
            return self._failed(command, 'The server is offline, so the command did not run.')
        staging = Environments.staging(command.project)
        setup = DeploySetups.of(command.project)
        instructions = {
            'id': str(command.pk),
            'command': command.command,
            'name': staging.label,
            'compose_file': DeployTargets.settings(setup, EnvironmentKind.STAGING).compose_file,
            'seconds': RUN_SECONDS,
            'masked': EnvironmentVariables(setup).secret_values(staging),
            **({'container': container['name']} if container else {}),
        }
        AgentChannel.send(machine.pk, {'type': 'machine.command', 'command': instructions})
        return command

    def decline(self, command: ServerCommand, user: Any) -> ServerCommand:
        return self._decide(command, user, ServerCommandState.DECLINED)

    @classmethod
    def expire(cls, command: ServerCommand) -> None:
        """Never to be run: nobody is waiting on it any more."""
        cls._move(ServerCommand.objects.filter(pk=command.pk), ServerCommandState.WAITING, state=ServerCommandState.EXPIRED)
        command.refresh_from_db()

    @classmethod
    def settle(cls, chat: dict[str, Any]) -> None:
        """A chat's commands nobody answered in time expired, and those the runner never said the end of failed. Every
        chat's, with `{}`: the minute's sweep, so a card moves on while nobody reads the list."""
        now = timezone.now()
        commands = ServerCommand.objects.filter(**chat)
        cls._move(
            commands.filter(created_at__lt=now - ANSWER_WITHIN), ServerCommandState.WAITING,
            state=ServerCommandState.EXPIRED,
        )
        cls._move(
            commands.filter(decided_at__lt=now - LOST_AFTER), ServerCommandState.RUNNING,
            state=ServerCommandState.FAILED, error='The server did not say how the command ended.', finished_at=now,
        )

    @staticmethod
    def of_chat(chat: dict[str, Any]):
        """A chat's commands, newest first."""
        return ServerCommand.objects.filter(**chat).order_by('-created_at')

    @staticmethod
    def find(chat: dict[str, Any], command_id: str) -> ServerCommand | None:
        if not UuidText.is_valid(command_id):
            return None
        return ServerCommand.objects.filter(pk=command_id, **chat).select_related('machine', 'project').first()

    # ── what the runner says ───────────────────────────────────────

    @classmethod
    def output(cls, machine_id: Any, message: dict) -> None:
        lines = [line for line in message.get('lines') or [] if isinstance(line, str)]
        if lines:
            cls._running(machine_id, message).filter(state=ServerCommandState.RUNNING).update(output=Concat('output', Value(''.join(f'{line}\n' for line in lines))))

    @classmethod
    def finish(cls, machine_id: Any, message: dict) -> None:
        code = message.get('exit_code')
        code = code if isinstance(code, int) else None
        error = str(message.get('error') or '')[:2000]
        if message.get('timed_out') is True:
            error = f'It ran past {RUN_SECONDS // 60} minutes and was stopped.'
        cls._move(
            cls._running(machine_id, message), ServerCommandState.RUNNING,
            state=ServerCommandState.SUCCEEDED if code == 0 and not error else ServerCommandState.FAILED,
            exit_code=code, error=error, finished_at=timezone.now(),
        )

    # ── helpers ────────────────────────────────────────────────────

    @classmethod
    def _usable_machine(cls, project: Any, service: str) -> tuple[Any, str]:
        """The server it runs on, and the service it runs inside: none beside the code on one server."""
        infrastructure = DeploySetups.target(DeploySetups.of(project), EnvironmentKind.STAGING)
        machine = Infrastructures.node(infrastructure)
        if Infrastructures.mode(infrastructure) != DeployMode.SWARM:
            service = ''
        elif not service:
            raise ServerCommandRefused(
                f'Staging runs across the servers of {infrastructure.name}, with no Compose project beside its code. '
                'Give the service to run the command inside, such as web.',
            )
        elif cls._container(project, service) is None:
            raise ServerCommandRefused(f'No container of {service} runs on staging now. Check its name, or deploy staging.')
        if machine is None:
            raise ServerCommandRefused(
                'Staging has nowhere to deploy yet. Ask the developer to pick where in Deployments, under Settings.',
            )
        if machine.state != MachineState.ONLINE:
            raise ServerCommandRefused(f'The server {machine.name} is offline, so nothing can run on it now.')
        if not AgentVersion.runs_commands(machine):
            raise ServerCommandRefused(
                f'The runner on {machine.name} is too old to run commands. Ask the developer to update it in '
                'Settings, under Machines.',
            )
        return machine, service

    @staticmethod
    def _container(project: Any, service: str) -> tuple[Any, dict] | None:
        """A running container of a service of staging's deploy being served, with the server it runs on."""
        served = Deployments.served(Environments.staging(project))
        if served is None:
            return None
        return next(
            (
                (node, container) for node, container in DeploymentContainers.located(served)
                if container.get('service') in (service, f'{served.name}_{service}') and container.get('state') == 'running'
            ),
            None,
        )

    @classmethod
    def _decide(cls, command: ServerCommand, user: Any, state: str) -> ServerCommand:
        """Only a command still waiting; one answered in the meantime is refused."""
        moved = cls._move(
            ServerCommand.objects.filter(pk=command.pk), ServerCommandState.WAITING,
            state=state, decided_by=user, decided_at=timezone.now(),
        )
        command.refresh_from_db()
        if not moved:
            raise ServerCommandRefused('This command was already answered.')
        return command

    @classmethod
    def _failed(cls, command: ServerCommand, error: str) -> ServerCommand:
        cls._move(
            ServerCommand.objects.filter(pk=command.pk), ServerCommandState.RUNNING,
            state=ServerCommandState.FAILED, error=error, finished_at=timezone.now(),
        )
        command.refresh_from_db()
        return command

    @staticmethod
    def _move(commands, from_state: str, **fields: Any) -> int:
        """Those of `commands` still in `from_state`, moved on, and their chats told: how many were."""
        ids = list(commands.filter(state=from_state).values_list('pk', flat=True))
        if not ids:
            return 0
        moved = ServerCommand.objects.filter(pk__in=ids, state=from_state).update(updated_at=timezone.now(), **fields)
        ServerCommandEvents.changed(ids)
        return moved

    @staticmethod
    def _running(machine_id: Any, message: dict):
        command_id = str(message.get('id') or '')
        if not UuidText.is_valid(command_id):
            return ServerCommand.objects.none()
        return ServerCommand.objects.filter(pk=command_id, machine_id=machine_id)
