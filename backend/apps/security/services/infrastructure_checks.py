"""`InfrastructureChecks` — what a deployed environment runs that leaves it open, as findings."""

from __future__ import annotations

import re

from apps.security.enums import FindingKind, Severity
from apps.machines.services import PublishedPort

from apps.security.services.found_finding import FoundFinding
from apps.security.services.live_environment import LiveEnvironment

__all__ = ['InfrastructureChecks']

TOOL = 'live-checks'

#: Ports that serve data or control, never the public: what listens on each, and how bad it is to open it to anyone.
DATA_PORTS = {
    5432: ('PostgreSQL', Severity.HIGH), 3306: ('MySQL', Severity.HIGH), 6379: ('Redis', Severity.HIGH),
    27017: ('MongoDB', Severity.HIGH), 9200: ('Elasticsearch', Severity.HIGH), 11211: ('Memcached', Severity.HIGH),
    5672: ('RabbitMQ', Severity.HIGH), 15672: ('The RabbitMQ admin', Severity.HIGH),
    2375: ('The Docker API', Severity.CRITICAL), 2376: ('The Docker API', Severity.CRITICAL),
}

#: A variable whose name says it holds a credential.
SECRET_NAME = re.compile(r'(PASSWORD|PASSWD|SECRET|TOKEN|PRIVATE_KEY|API_KEY|ACCESS_KEY|CREDENTIAL|DATABASE_URL|_DSN$)', re.IGNORECASE)


class InfrastructureChecks:
    """Read from what the servers report and the variables kept, never from the repository: a Compose file can say one
    thing and the server run another. Each check is the same finding from scan to scan by environment, service and
    what it is about."""

    def findings(self, environments: list[LiveEnvironment]) -> list[FoundFinding]:
        return [finding for environment in environments for finding in self._of(environment)]

    def _of(self, environment: LiveEnvironment) -> list[FoundFinding]:
        found = []
        for server, container in environment.containers:
            service = container.get('service') or container.get('name') or ''
            found += self._open_ports(environment, server, service, container)
            if container.get('privileged'):
                found.append(self._finding(
                    environment, server, service, 'privileged-container', Severity.HIGH,
                    title=f'{service} runs privileged',
                    description=f'{service} in {environment.name} runs with every privilege on {server}: anyone who breaks into it controls the server.',
                    fix='Take `privileged: true` out of its Compose service, and add only the capabilities it needs.',
                ))
            if container.get('docker_socket'):
                found.append(self._finding(
                    environment, server, service, 'docker-socket', Severity.HIGH,
                    title=f"{service} can control the server's Docker",
                    description=f"{service} in {environment.name} mounts Docker's socket on {server}, so it can start, stop and read every container there.",
                    fix='Remove the docker.sock volume from it.',
                ))
        for key in sorted(key for key in environment.plain_keys if SECRET_NAME.search(key)):
            found.append(self._finding(
                environment, '', '', 'plain-secret-variable', Severity.MEDIUM,
                title=f'{key} is not marked secret',
                description=f"{key} in {environment.name} looks like a credential but is a plain variable, so deploy logs and the environment's settings show it.",
                fix="Mark it secret in the environment's variables, then redeploy.", about=key,
            ))
        return found

    def _open_ports(self, environment: LiveEnvironment, server: str, service: str, container: dict) -> list[FoundFinding]:
        found = []
        for port in container.get('ports') or []:
            published = PublishedPort.read(port)
            if published is None or published.address or published.inside not in DATA_PORTS:
                continue
            what, severity = DATA_PORTS[published.inside]
            found.append(self._finding(
                environment, server, service, 'open-data-port', severity,
                title=f'{what} is open to the internet',
                description=(
                    f"{service} in {environment.name} publishes port {published.host} on every address {server} has, so anyone "
                    'who finds it can try to sign in.'
                ),
                fix='Remove its published port, or bind it to 127.0.0.1, so only the services beside it reach it.',
                port=published.host, about=str(published.inside),
            ))
        return found

    @staticmethod
    def _finding(environment: LiveEnvironment, server: str, service: str, rule: str, severity: str, *, title: str, description: str, fix: str, port: int | None = None, about: str = '') -> FoundFinding:
        return FoundFinding(
            kind=FindingKind.INFRASTRUCTURE,
            tool=TOOL,
            rule=rule,
            severity=severity,
            title=title,
            description=description,
            location={
                'path': '', 'environment': environment.name, 'environment_kind': environment.kind, 'service': service,
                'server': server, 'fix': fix, **({'port': port} if port else {}),
            },
            identity=f"{environment.name}|{service}|{rule}{':' + about if about else ''}",
        )
