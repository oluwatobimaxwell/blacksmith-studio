"""`PortAssignments` — the ports on a server given to an environment's services that Settings marks as given: each
port its Compose file opens there replaced by a free one from a range kept for it, the port in its container kept."""

from __future__ import annotations

from dataclasses import replace
from typing import Callable, Sequence

from django.db import IntegrityError, transaction

from apps.machines.models import Machine
from apps.machines.services import PublishedPort

from apps.deployments.errors import DeployRefused
from apps.deployments.models import Environment, PortAssignment
from apps.deployments.services.compose_service import ComposeService
from apps.deployments.services.deploy_settings import DeploySettings

__all__ = ['PortAssignments']

#: Where given ports come from: above what apps usually open by hand, below what the system hands out on its own.
GIVEN = range(20000, 30000)
#: Shown in place of a port not given yet, where it would be.
NOT_GIVEN = '<given at deploy>'


class PortAssignments:
    """Free means not given to another environment on the server, and not open by any container its runner last
    reported; the runner's own check still refuses one something else opened since."""

    @classmethod
    def applied(
        cls, environment: Environment, machine: Machine, settings: DeploySettings, read_services: Callable[[], Sequence[ComposeService]],
    ) -> DeploySettings:
        """`settings` with each given service's ports, as the runner writes ports set by hand."""
        if not settings.auto_ports:
            return settings
        services = {service.name: service for service in read_services()}
        ports = dict(settings.tuning.get('ports') or {})
        for name in settings.auto_ports:
            ports[name] = [
                {'published': cls._given(environment, machine, name, target), 'target': target}
                for target in cls._targets(services.get(name), name, settings.compose_file)
            ]
        return replace(settings, tuning={**settings.tuning, 'ports': ports})

    @staticmethod
    def shown(environment: Environment | None, settings: DeploySettings) -> DeploySettings:
        """`settings` as a page shows them before a deploy: each given service's ports as last given, else none yet."""
        if not settings.auto_ports:
            return settings
        given = list(PortAssignment.objects.filter(environment=environment).order_by('created_at')) if environment else []
        ports = dict(settings.tuning.get('ports') or {})
        for name in settings.auto_ports:
            ports[name] = [{'published': each.published, 'target': each.target} for each in given if each.service == name] or [{'published': NOT_GIVEN, 'target': 0}]
        return replace(settings, tuning={**settings.tuning, 'ports': ports})

    @staticmethod
    def release(environment: Environment) -> None:
        """A branch taken down: its ports free for others."""
        PortAssignment.objects.filter(environment=environment).delete()

    @staticmethod
    def _targets(service: ComposeService | None, name: str, compose_file: str) -> list[int]:
        """The container side of each port it opens on the server, else the one it listens on."""
        if service is None:
            raise DeployRefused(f'{name} is given its ports in Settings, but it is not a service of {compose_file}.')
        targets = list(dict.fromkeys(each['target'] for each in service.ports)) or ([service.port] if service.port else [])
        if not targets:
            raise DeployRefused(f'{name} is given its ports in Settings, but {compose_file} does not say a port it listens on.')
        return targets

    @classmethod
    def _given(cls, environment: Environment, machine: Machine, service: str, target: int) -> int:
        """The one it already has on this server; else the first free, taken for it."""
        held = PortAssignment.objects.filter(environment=environment, service=service, target=target).first()
        if held is not None and held.machine_id == machine.pk:
            return held.published
        for published in cls._free(machine):
            try:
                with transaction.atomic():
                    if held is not None:
                        PortAssignment.objects.filter(pk=held.pk).update(machine=machine, published=published)
                    else:
                        PortAssignment.objects.create(environment=environment, machine=machine, service=service, target=target, published=published)
                return published
            except IntegrityError:
                continue
        raise DeployRefused(f'No port from {GIVEN.start} to {GIVEN.stop - 1} is free on {machine.name} for {service}.')

    @classmethod
    def _free(cls, machine: Machine):
        taken = set(PortAssignment.objects.filter(machine=machine).values_list('published', flat=True)) | cls._open(machine)
        return (port for port in GIVEN if port not in taken)

    @staticmethod
    def _open(machine: Machine) -> set[int]:
        """The ports on the server its containers opened, as its runner last said: `80→8080/tcp`."""
        found = set()
        for container in machine.containers or []:
            for port in container.get('ports') or [] if isinstance(container, dict) else []:
                published = PublishedPort.read(port)
                if published is not None:
                    found.add(published.host)
        return found
