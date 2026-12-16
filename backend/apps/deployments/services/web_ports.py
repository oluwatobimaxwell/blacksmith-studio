"""`WebPorts` — the port each web service listens on in its container for one deploy: the one Settings name, or, where
they name none, the one its Compose file says at the commit deployed, so each branch follows its own file."""

from __future__ import annotations

from dataclasses import replace
from typing import Callable, Sequence

from apps.deployments.errors import DeployRefused
from apps.deployments.services.compose_service import ComposeService
from apps.deployments.services.deploy_settings import DeploySettings

__all__ = ['WebPorts']


class WebPorts:
    @classmethod
    def resolved(cls, settings: DeploySettings, read_services: Callable[[], Sequence[ComposeService]]) -> DeploySettings:
        """`settings` with every web service's port a number; the Compose file read only when one names none."""
        if all(each.get('port') for each in settings.web_services):
            return settings
        found = {service.name: service.port for service in read_services()}
        return replace(settings, web_services=tuple(cls._resolved(each, found, settings.compose_file) for each in settings.web_services))

    @staticmethod
    def _resolved(web: dict, found: dict[str, int | None], compose_file: str) -> dict:
        if web.get('port'):
            return web
        service = web['service']
        if service not in found:
            raise DeployRefused(f'{service} receives web traffic, but it is not a service of {compose_file}.')
        if not found[service]:
            raise DeployRefused(
                f'{compose_file} does not say the port {service} listens on. Add an expose entry for it, or set its port '
                'in Settings, under Configuration.',
            )
        return {**web, 'port': found[service]}
