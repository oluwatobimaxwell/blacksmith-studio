"""`TargetOverrides` — what a deploy target may set differently from its project's defaults, each checked and kept in
one shape."""

from __future__ import annotations

from typing import Any

from services.machine_agent.agent.deploy_rules import DeployRules

from apps.deployments.errors import DeployRefused

__all__ = ['TargetOverrides']

#: Each a setting of the project's own, overridden whole.
DEFAULTS = ('compose_file', 'compose_files', 'web_services')
#: Each the runner's, in the file it lays over the project's.
TUNING = ('replicas', 'resources', 'ports', 'rolling_update', 'health_wait_seconds')
#: Each worked out by us at each deploy: the services whose ports on the server are given, not set.
ASSIGNED = ('auto_ports',)
#: What the services already running only take on when deployed again; the rest shapes how the next deploy goes.
RUNNING = ('compose_file', 'compose_files', 'web_services', 'replicas', 'resources', 'ports', 'auto_ports')
MOST_REPLICAS = 20
MOST_COMPOSE_FILES = 5
MOST_PORTS = 20
PORTS = (1, 65535)
CPUS = (0.05, 64.0)
MEMORY_MB = (16, 262_144)
PARALLELISM = (1, 10)
DELAY_SECONDS = (0, 600)
HEALTH_WAIT_SECONDS = (10, 1800)


class TargetOverrides:
    """Every key is optional. Each method refuses, in a sentence, what a deploy could not use."""

    KEYS = (*DEFAULTS, *TUNING, *ASSIGNED)

    @classmethod
    def checked(cls, key: str, value: Any) -> Any:
        """`value` for `key`, as it is kept."""
        if key not in cls.KEYS:
            raise DeployRefused(f'{key} is not something a target can set.')
        return getattr(cls, f'_{key}')(value)

    @staticmethod
    def _compose_file(value: Any) -> str:
        path = str(value or '').strip()
        TargetOverrides._refuse(DeployRules.compose_file_problem(path))
        return path

    @classmethod
    def _compose_files(cls, value: Any) -> list[str]:
        if not isinstance(value, list) or len(value) > MOST_COMPOSE_FILES:
            raise DeployRefused(f'Give at most {MOST_COMPOSE_FILES} extra Compose files, as a list.')
        return [cls._compose_file(each) for each in value]

    @classmethod
    def _web_services(cls, value: Any) -> list[dict]:
        services = [
            {'service': str(each.get('service') or '').strip(), 'port': each.get('port')}
            for each in value if isinstance(each, dict)
        ] if isinstance(value, list) else []
        cls._refuse(DeployRules.services_problem(services, port_from_file=True))
        return services

    @classmethod
    def _replicas(cls, value: Any) -> dict[str, int]:
        return {cls._service(name): cls._number(count, 1, MOST_REPLICAS, f'Replicas of {name}') for name, count in cls._map(value).items()}

    @classmethod
    def _auto_ports(cls, value: Any) -> list[str]:
        """Each a service whose every port its Compose file opens on the server is given a free one, the same port
        in its container: so environments and branches on one server never ask for the same."""
        if not isinstance(value, list) or len(value) > MOST_PORTS:
            raise DeployRefused(f'Give at most {MOST_PORTS} services whose ports are given, as a list.')
        return list(dict.fromkeys(cls._service(name) for name in value))

    @classmethod
    def _resources(cls, value: Any) -> dict[str, dict]:
        kept = {}
        for name, spec in cls._map(value).items():
            limits = cls._map(spec)
            unknown = set(limits) - {'cpus', 'memory_mb', 'cpus_reserved', 'memory_mb_reserved'}
            if unknown:
                raise DeployRefused(f'{name} sets {", ".join(sorted(unknown))}, which is not a resource a target can set.')
            kept[cls._service(name)] = {
                **{key: cls._number(limits[key], *CPUS, f'CPUs of {name}', whole=False) for key in ('cpus', 'cpus_reserved') if key in limits},
                **{key: cls._number(limits[key], *MEMORY_MB, f'Memory of {name}, in MB') for key in ('memory_mb', 'memory_mb_reserved') if key in limits},
            }
        return kept

    @classmethod
    def _ports(cls, value: Any) -> dict[str, list[dict]]:
        """In place of each named service's own; one port on the server goes to one service only."""
        kept: dict[str, list[dict]] = {}
        taken: dict[int, str] = {}
        for name, ports in cls._map(value).items():
            service = cls._service(name)
            if not isinstance(ports, list) or len(ports) > MOST_PORTS:
                raise DeployRefused(f'Give at most {MOST_PORTS} ports for {service}, as a list.')
            kept[service] = []
            for port in ports:
                if not isinstance(port, dict):
                    raise DeployRefused(f'Give each port of {service} as its port on the server and in its container.')
                pair = port
                published = cls._number(pair.get('published'), *PORTS, f'The server port of {service}')
                target = cls._number(pair.get('target'), *PORTS, f'The container port of {service}')
                if published in taken:
                    raise DeployRefused(f'{taken[published]} and {service} both open port {published} on the server. Give each its own.')
                taken[published] = service
                kept[service].append({'published': published, 'target': target})
        return kept

    @classmethod
    def _rolling_update(cls, value: Any) -> dict:
        spec = cls._map(value)
        return {
            **({'parallelism': cls._number(spec['parallelism'], *PARALLELISM, 'Tasks updated at once')} if 'parallelism' in spec else {}),
            **({'delay_seconds': cls._number(spec['delay_seconds'], *DELAY_SECONDS, 'The wait between updates, in seconds')} if 'delay_seconds' in spec else {}),
            **({'rollback': spec['rollback'] is True} if 'rollback' in spec else {}),
        }

    @classmethod
    def _health_wait_seconds(cls, value: Any) -> int:
        return cls._number(value, *HEALTH_WAIT_SECONDS, 'The wait for healthy services, in seconds')

    @staticmethod
    def _number(value: Any, least: float, most: float, what: str, *, whole: bool = True) -> Any:
        if isinstance(value, bool) or not isinstance(value, int if whole else (int, float)) or not least <= value <= most:
            raise DeployRefused(f'{what} must be a {"whole " if whole else ""}number from {least:g} to {most:g}.')
        return value

    @staticmethod
    def _map(value: Any) -> dict:
        if not isinstance(value, dict):
            raise DeployRefused('Give it by service name.')
        return value

    @staticmethod
    def _service(name: Any) -> str:
        text = str(name or '').strip()
        if not text:
            raise DeployRefused('Name the service.')
        return text

    @staticmethod
    def _refuse(problem: str) -> None:
        if problem:
            raise DeployRefused(problem)
