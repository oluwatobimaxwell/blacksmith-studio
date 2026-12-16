"""A release the backend asked for: which one, the services to run, and
what each app container may use."""
from __future__ import annotations

from dataclasses import dataclass

from services.preview_host.server.daemon import Resources
from services.preview_host.server.errors import HostError
from services.preview_host.server.naming import Names
from services.preview_host.server.releases import ServiceSpec
from services.preview_host.server.api.request_hostname import RequestHostname

__all__ = ['ReleaseRequest']


@dataclass(frozen=True)
class ReleaseRequest:
    release: str
    hostname: str
    services: list[ServiceSpec]
    resources: Resources

    @classmethod
    def parse(cls, body: dict) -> 'ReleaseRequest':
        release = str(body.get('release') or '')
        if not Names.is_safe(release):
            raise HostError('bad release', 400)
        services = [ServiceSpec.parse(one) for one in body.get('services') or []]
        if not services:
            raise HostError('a release needs at least one service', 400)
        return cls(
            release=release, hostname=RequestHostname.parse(body), services=services,
            resources=Resources.parse(body.get('resources')),
        )
