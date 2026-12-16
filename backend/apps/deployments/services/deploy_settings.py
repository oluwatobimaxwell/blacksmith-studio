"""`DeploySettings` — how one kind of a project's environments deploys: the project's defaults with its target's
overrides over them."""

from __future__ import annotations

from dataclasses import dataclass, field

__all__ = ['DeploySettings']


@dataclass(frozen=True)
class DeploySettings:
    compose_file: str
    #: Laid over the Compose file, in order.
    compose_files: tuple[str, ...] = ()
    #: `[{'service', 'port'}]`, the first served at the environment's own address.
    web_services: tuple[dict, ...] = ()
    #: What the runner writes into one more Compose file: `replicas`, `resources`, `rolling_update` and
    #: `health_wait_seconds`, each only when the target sets it.
    tuning: dict = field(default_factory=dict)
    #: The services whose ports on the server are given at each deploy, in place of what the Compose file says.
    auto_ports: tuple[str, ...] = ()
