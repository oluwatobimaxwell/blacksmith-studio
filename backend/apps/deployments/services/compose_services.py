"""`ComposeServices` — the services a project's Compose file defines, read from its repository."""

from __future__ import annotations

from dataclasses import replace
from typing import Any

import yaml

from apps.machines.services import MachineAddresses
from apps.previews.services import PreviewSource
from apps.projects.models import Project
from services.machine_agent.agent.deploy_rules import DeployRules

from apps.deployments.enums import EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.services.compose_service import ComposeService
from apps.deployments.services.deploy_setups import DeploySetups
from apps.deployments.services.environment_labels import EnvironmentLabels
from apps.deployments.services.environments import Environments

__all__ = ['ComposeServices']


class ComposeServices:
    """Read on the branch asked for, or the default branch, which is what staging deploys unless it is given another."""

    def read_with_addresses(self, project: Project, compose_file: str, branch: str = '') -> list[ComposeService]:
        """Each with where staging would serve it, so the setup can show it before anything is deployed."""
        services = self.read(project, compose_file, branch)
        machine = DeploySetups.node(project, EnvironmentKind.STAGING)
        if machine is None or not MachineAddresses.available():
            return services
        label = Environments.staging(project).label
        return [
            replace(
                service,
                main_address=MachineAddresses.host(machine, EnvironmentLabels.for_service(label, service.name, is_first=True)),
                address=MachineAddresses.host(machine, EnvironmentLabels.for_service(label, service.name, is_first=False)),
            )
            for service in services
        ]

    def read(self, project: Project, compose_file: str, branch: str = '') -> list[ComposeService]:
        problem = DeployRules.compose_file_problem(compose_file)
        if problem:
            raise DeployRefused(problem)
        source = PreviewSource(project)
        data = source.read(compose_file, branch or source.default_branch())
        if data is None:
            raise DeployRefused(f'There is no {compose_file} on {branch or "the default branch"}.')
        return self.parse(data, compose_file)

    @classmethod
    def parse(cls, data: bytes, compose_file: str) -> list[ComposeService]:
        try:
            document = yaml.safe_load(data) or {}
        except yaml.YAMLError as exc:
            raise DeployRefused(f'{compose_file} is not valid YAML.') from exc
        services = document.get('services') if isinstance(document, dict) else None
        if not isinstance(services, dict):
            raise DeployRefused(f'{compose_file} defines no services.')
        return [
            ComposeService(name=str(name), port=cls._port(spec), volumes=cls._volumes(spec), binds=cls._binds(spec), ports=cls._published(spec))
            for name, spec in services.items()
        ]

    @classmethod
    def _port(cls, spec: Any) -> int | None:
        if not isinstance(spec, dict):
            return None
        for entry in [*(spec.get('expose') or []), *(spec.get('ports') or [])]:
            port = cls._container_port(entry)
            if port:
                return port
        return None

    @classmethod
    def _published(cls, spec: Any) -> tuple[dict, ...]:
        """Each of its `ports` that names a port on the server: `"8080:80"`, `"127.0.0.1:8080:80/tcp"` or
        `{published: 8080, target: 80}`. One that leaves the server's port to Docker, or gives a range, is left out."""
        found = []
        for entry in (spec.get('ports') or []) if isinstance(spec, dict) else []:
            if isinstance(entry, dict):
                published, target = str(entry.get('published') or ''), str(entry.get('target') or '')
            else:
                parts = str(entry).split('/')[0].split(':')
                published, target = (parts[-2], parts[-1]) if len(parts) > 1 else ('', '')
            if published.isdigit() and target.isdigit():
                found.append({'published': int(published), 'target': int(target)})
        return tuple(found)

    @staticmethod
    def _container_port(entry: Any) -> int | None:
        """`80`, `"8080:80"`, `"127.0.0.1:8080:80/tcp"` or `{target: 80}`: the port inside the container."""
        if isinstance(entry, dict):
            entry = entry.get('target')
        text = str(entry or '').split('/')[0].rsplit(':', 1)[-1].split('-')[0]
        return int(text) if text.isdigit() and 0 < int(text) < 65536 else None

    @classmethod
    def _volumes(cls, spec: Any) -> tuple[str, ...]:
        return tuple(dict.fromkeys(source for kind, source in cls._mounts(spec) if kind == 'volume' and source))

    @classmethod
    def _binds(cls, spec: Any) -> bool:
        return any(kind == 'bind' for kind, _ in cls._mounts(spec))

    @staticmethod
    def _mounts(spec: Any) -> list[tuple[str, str]]:
        """`(kind, source)` of each of its `volumes`: `data:/var/lib/x`, `./src:/app` or `{type: volume, source: data}`.
        A source that is a path is a bind mount; none at all, a volume of its container alone."""
        if not isinstance(spec, dict):
            return []
        found = []
        for entry in spec.get('volumes') or []:
            if isinstance(entry, dict):
                found.append((str(entry.get('type') or 'volume'), str(entry.get('source') or '')))
                continue
            parts = str(entry).split(':')
            source = parts[0] if len(parts) > 1 else ''
            found.append(('bind' if source.startswith(('.', '/', '~', '$')) else 'volume', source))
        return found
