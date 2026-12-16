"""`ServicePlacements` — the server each service of an environment keeps its data on, across an infrastructure's
servers: picked by the workspace's owners and admins, and its data moved there by the main server's runner."""

from __future__ import annotations

from typing import Any

from apps.machines.enums import DeployMode, MachineState
from apps.machines.models import Machine
from apps.machines.runner_reason import RunnerReason
from apps.machines.services import AgentChannel, AgentVersion, Infrastructures, SwarmMembership
from utils.uuid_text import UuidText

from apps.deployments.enums import DeploymentState
from apps.deployments.errors import DeployRefused
from apps.deployments.models import DeploySetup, Environment, ServicePlacement
from apps.deployments.services.compose_service import ComposeService
from apps.deployments.services.compose_services import ComposeServices
from apps.deployments.services.deploy_events import DeployEvents
from apps.deployments.services.deploy_setups import DeploySetups
from apps.deployments.services.deploy_targets import DeployTargets

__all__ = ['ServicePlacements']



class ServicePlacements:
    """A service without a placement runs on the main server, as one that keeps a folder of the code must, and two
    sharing a volume stay together there. A move stops the service, copies its volumes over the servers' encrypted
    network, and starts it on the other server; the next deploys keep it there. One a request: the Compose file is
    read from the repository once."""

    def __init__(self) -> None:
        self._read: list[ComposeService] | None = None
        self._setup: DeploySetup | None = None

    def listing(self, environment: Environment) -> list[dict]:
        """Each of its services with data: where it runs, where it is moving to, why a move failed, and why it cannot
        be moved, if it cannot."""
        main = Infrastructures.node(self._infrastructure(environment))
        services = self._services(environment)
        placed = {each.service: each for each in environment.placements.all()}
        rows = []
        for service in (each for each in services if each.volumes or each.binds):
            placement = placed.get(service.name)
            rows.append({
                'service': service.name,
                'machine': placement.machine_id if placement else (main.pk if main else None),
                'moving_to': placement.moving_to_id if placement else None,
                'error': placement.error if placement else '',
                'problem': self.problem(service, services),
            })
        return rows

    def place(self, environment: Environment, service_name: str, machine_id: Any) -> ServicePlacement:
        """Moving to `machine_id`, a server of its infrastructure; the main server takes it back."""
        infrastructure = self._infrastructure(environment)
        if Infrastructures.mode(infrastructure) != DeployMode.SWARM:
            raise DeployRefused(f'A service can be moved once {infrastructure.name} has more than one server.')
        main = Infrastructures.node(infrastructure)
        machine = infrastructure.nodes.filter(pk=machine_id).first() if UuidText.is_valid(str(machine_id)) else None
        services = self._services(environment)
        service = next((each for each in services if each.name == service_name), None)
        problem = self._move_problem(infrastructure, main, machine, service, services)
        if problem:
            raise DeployRefused(problem)
        placement = environment.placements.filter(service=service.name).first()
        if placement is not None and placement.moving_to_id:
            raise DeployRefused(f'{service.name} is being moved already. Wait until it is done.')
        where = placement.machine if placement is not None else main
        if where == machine:
            return placement or ServicePlacement(environment=environment, service=service.name, machine=main)
        if not self._is_deployed(environment, infrastructure):
            return self._settled(environment, service.name, machine, main)
        placement, _ = ServicePlacement.objects.update_or_create(
            environment=environment, service=service.name,
            defaults={'machine': where, 'moving_to': machine, 'error': ''},
        )
        AgentChannel.send(main.pk, {'type': 'machine.swarm', 'message': {
            'type': 'swarm_move', 'id': str(placement.pk), 'services': [f'{environment.label}_{service.name}'],
            'to': machine.facts['swarm_node_id'],
        }})
        DeployEvents.placed(environment)
        return placement

    @classmethod
    def moved(cls, machine_id: Any, message: dict) -> None:
        """The main's word on a move: the service runs where it went, or stays where it was and says why."""
        placement_id = str(message.get('id') or '')
        if not UuidText.is_valid(placement_id):
            return
        placement = ServicePlacement.objects.select_related('environment', 'moving_to', 'machine').filter(
            pk=placement_id, moving_to__isnull=False,
        ).first()
        if placement is None:
            return
        main = Infrastructures.node(placement.machine.infrastructure)
        if main is None or str(main.pk) != str(machine_id):
            return
        if not message.get('ok'):
            placement.moving_to = None
            placement.error = RunnerReason.of(message)
            placement.save(update_fields=['moving_to', 'error', 'updated_at'])
        else:
            cls._settled(placement.environment, placement.service, placement.moving_to, main)
        DeployEvents.placed(placement.environment)

    @staticmethod
    def for_deploy(environment: Environment, main: Machine) -> dict[str, str]:
        """`{service: node id}` of those it runs elsewhere than on the main server, for its stack file."""
        return {
            each.service: each.machine.facts['swarm_node_id']
            for each in environment.placements.select_related('machine').exclude(machine=main)
            if SwarmMembership.has_joined(each.machine)
        }

    @staticmethod
    def problem(service: ComposeService, services: list[ComposeService]) -> str:
        """Why a service with data has to stay on the main server, or nothing."""
        if service.binds:
            return f'{service.name} uses a folder of the code or the server, which is on the main server only.'
        shared = next((other.name for other in services if other.name != service.name and set(other.volumes) & set(service.volumes)), '')
        if shared:
            return f'{service.name} shares a volume with {shared}, so both stay on the main server.'
        return ''

    def _move_problem(self, infrastructure, main, machine, service, services) -> str:
        if service is None or not service.volumes:
            return 'Pick a service of the Compose file that keeps data in a volume.'
        problem = self.problem(service, services)
        if problem:
            return problem
        if machine is None or main is None:
            return f'Pick a server of {infrastructure.name}.'
        busy = Infrastructures.busy(infrastructure)
        if busy:
            return busy
        if main.state != MachineState.ONLINE or not AgentVersion.moves_services(main):
            return f'{main.name} is offline or runs an older runner, so nothing can be moved now.'
        if machine.state != MachineState.ONLINE or not SwarmMembership.has_joined(machine):
            return f'{machine.name} is not online in the swarm. Wait until it is.'
        return ''

    @staticmethod
    def _settled(environment: Environment, service: str, machine: Machine, main: Machine) -> ServicePlacement:
        """Where it runs now: no placement for the main server, which is where a service runs without one."""
        if machine == main:
            environment.placements.filter(service=service).delete()
            return ServicePlacement(environment=environment, service=service, machine=main)
        placement, _ = ServicePlacement.objects.update_or_create(
            environment=environment, service=service, defaults={'machine': machine, 'moving_to': None, 'error': ''},
        )
        return placement

    @staticmethod
    def _is_deployed(environment: Environment, infrastructure) -> bool:
        """Whether it has run on the infrastructure, so there is a service and data to move."""
        return environment.deployments.filter(state=DeploymentState.SUCCEEDED, machine__infrastructure=infrastructure).exists()

    def _services(self, environment: Environment) -> list[ComposeService]:
        if self._read is None:
            settings = DeployTargets.settings(self._setup_of(environment), environment.kind)
            self._read = ComposeServices().read(environment.project, settings.compose_file)
        return self._read

    def _setup_of(self, environment: Environment) -> DeploySetup:
        if self._setup is None:
            self._setup = DeploySetups.of(environment.project)
        return self._setup

    def _infrastructure(self, environment: Environment):
        infrastructure = DeploySetups.target(self._setup_of(environment), environment.kind)
        if infrastructure is None:
            raise DeployRefused('Pick where it deploys in Settings first.')
        return infrastructure
