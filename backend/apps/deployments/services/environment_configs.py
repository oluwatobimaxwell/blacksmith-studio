"""`EnvironmentConfigs` — what `{env.configs…}` names for one deploy of an environment: the environment itself, and each
service of its Compose file with its address and ports."""

from __future__ import annotations

from typing import Callable, Sequence

from apps.machines.models import Machine
from apps.machines.services import MachineAddresses
from apps.previews.services import VariableReference

from apps.deployments.errors import DeployRefused
from apps.deployments.web_entry import WebEntry
from apps.deployments.services.compose_service import ComposeService
from apps.deployments.services.deploy_settings import DeploySettings

__all__ = ['EnvironmentConfigs']


class EnvironmentConfigs:
    """The Compose file is read only when a value names one of its services, and once."""

    def __init__(
        self, *, name: str, kind: str, branch: str, settings: DeploySettings, machine: Machine | None, web: Sequence[WebEntry],
        read_services: Callable[[], Sequence[ComposeService]],
    ) -> None:
        """On `machine`, each web service at the address it is served at there; none before it has a server."""
        self._environment = {'name': name, 'kind': kind, 'branch': branch}
        self._compose_file = settings.compose_file
        #: The ports its target opens on the server in place of a service's own, `{service: [{'published', 'target'}]}`.
        self._opened = settings.tuning.get('ports') or {}
        #: Each web service's address, `shop-3f9a-api.box.example.dev`.
        self._hosts = {entry.service: MachineAddresses.host(machine, entry.label) for entry in web} if machine and MachineAddresses.available() else {}
        #: Each web service's port in its container, as Settings names it.
        self._web_ports = {entry.service: entry.port for entry in web}
        self._read_services = read_services
        self._services: dict[str, ComposeService] | None = None
        self._unreadable: DeployRefused | None = None

    def environment_fields(self) -> tuple[str, ...]:
        """What `{env.configs.<field>}` names of the environment itself."""
        return tuple(self._environment)

    def service_names(self) -> list[str]:
        """Every service a reference may name: its web services, and those of its Compose file when it can be read."""
        try:
            read = set(self._compose_services())
        except DeployRefused:
            read = set()
        return sorted(set(self._web_ports) | read)

    def value(self, reference: VariableReference) -> str:
        if not reference.is_service_config:
            return self._environment[reference.field]
        service = reference.service
        if service not in self._web_ports and service not in self._compose_services():
            raise DeployRefused(f'{{{reference.text}}}: {service} is not a service of {self._compose_file}.')
        fields = {'url': self._url, 'host': self._host, 'port': self._port, 'target_port': self._target_port, 'internal_url': self._internal_url}
        return fields[reference.field](service, reference)

    def _host(self, service: str, reference: VariableReference) -> str:
        if service not in self._hosts:
            raise DeployRefused(
                f'{{{reference.text}}}: {service} receives no web traffic, so it has no address. Name it among the web '
                'services in Settings, under Configuration.',
            )
        return self._hosts[service]

    def _url(self, service: str, reference: VariableReference) -> str:
        return f'https://{self._host(service, reference)}'

    def _target_port(self, service: str, reference: VariableReference) -> str:
        found = self._web_ports.get(service) or self._compose_services()[service].port
        if found is None:
            raise DeployRefused(f'{{{reference.text}}}: {self._compose_file} does not say the port {service} listens on.')
        return str(found)

    def _port(self, service: str, reference: VariableReference) -> str:
        """The first it opens on the server: its target's, which replace the Compose file's, else the file's own."""
        opened = self._opened[service] if service in self._opened else getattr(self._compose_services().get(service), 'ports', ())
        if not opened:
            raise DeployRefused(f'{{{reference.text}}}: {service} opens no port on the server in {self._compose_file} or its settings.')
        return str(opened[0]['published'])

    def _internal_url(self, service: str, reference: VariableReference) -> str:
        return f'http://{service}:{self._target_port(service, reference)}'

    def _compose_services(self) -> dict[str, ComposeService]:
        """Read once: a file that could not be read is not asked for again, each use refused the same way."""
        if self._unreadable is not None:
            raise self._unreadable
        if self._services is None:
            try:
                self._services = {service.name: service for service in self._read_services()}
            except DeployRefused as refused:
                self._unreadable = refused
                raise
        return self._services
